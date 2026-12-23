import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer, type Plugin } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BOOTSTRAPPED_ADMIN_EMAIL = 'pawanpazi9178@gmail.com';
const firebaseConfigRaw = fs.existsSync(path.resolve(__dirname, 'firebase-applet-config.json'))
  ? JSON.parse(fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8'))
  : {};
const FIREBASE_PROJECT_ID = String(firebaseConfigRaw.projectId || '');
const FIREBASE_DB_ID = String(firebaseConfigRaw.firestoreDatabaseId || '(default)');

let cachedCerts: { certs: Record<string, string>; expiresAt: number } = {
  certs: {},
  expiresAt: 0,
};

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < cachedCerts.expiresAt && Object.keys(cachedCerts.certs).length > 0) {
    return cachedCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase auth certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  cachedCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [encodedHeader, encodedPayload, encodedSig] = parts;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;
  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  const signature = Buffer.from(encodedSig, 'base64url');
  if (!verifier.verify(cert, signature)) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
  if (!payload.sub || !/^[a-zA-Z0-9_-]{4,128}$/.test(payload.sub)) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
  };
}

async function isVerifiedAdminRequest(authHeader: string | undefined): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return false;

  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified) return false;

  if (verified.emailVerified && verified.email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }

  // Check Firestore admins/{uid} or users/{uid}.role === 'admin' using the caller's verified token
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIREBASE_DB_ID)}/documents`;

  const [adminDocRes, userDocRes] = await Promise.all([
    fetch(`${baseUrl}/admins/${encodeURIComponent(verified.uid)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    }).catch(() => null),
    fetch(`${baseUrl}/users/${encodeURIComponent(verified.uid)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    }).catch(() => null),
  ]);

  if (adminDocRes?.ok) return true;
  if (userDocRes?.ok) {
    const data = (await userDocRes.json().catch(() => null)) as {
      fields?: { role?: { stringValue?: string } };
    } | null;
    if (data?.fields?.role?.stringValue === 'admin') return true;
  }
  return false;
}

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface CommentaryRequestBody {
  matchTitle?: string;
  format?: string;
  venue?: string;
  innings?: number;
  battingTeam?: string;
  bowlingTeam?: string;
  overBallLabel?: string;
  strikerName?: string;
  nonStrikerName?: string;
  bowlerName?: string;
  runsBat?: number;
  extraType?: string;
  extraRuns?: number;
  penaltyRuns?: number;
  wicketType?: string;
  dismissedPlayerName?: string;
  fielderName?: string;
  nextBatterName?: string;
  scoreAfter?: string;
  oversAfter?: string;
  crr?: number;
  target?: number;
  runsNeeded?: number;
  ballsLeft?: number;
  rrr?: number;
  isPowerplay?: boolean;
  isFreeHit?: boolean;
  isSuperOver?: boolean;
  isWon?: boolean;
  isAllOut?: boolean;
  strikerRuns?: number;
  strikerBalls?: number;
}

function buildBallPrompt(body: CommentaryRequestBody): string {
  const eventParts: string[] = [];
  if (body.wicketType) {
    eventParts.push(
      `WICKET (${body.wicketType})${body.dismissedPlayerName ? ` — ${body.dismissedPlayerName} OUT` : ''}${body.fielderName ? ` (fielder: ${body.fielderName})` : ''}${body.nextBatterName ? `, next batter: ${body.nextBatterName}` : ''}`
    );
  }
  if (body.extraType && body.extraType !== 'none') {
    eventParts.push(`EXTRA: ${body.extraType} (+${body.extraRuns || 0} extra runs)`);
  }
  if (body.penaltyRuns && body.penaltyRuns > 0) {
    eventParts.push(`PENALTY: +${body.penaltyRuns} runs`);
  }
  if (typeof body.runsBat === 'number') {
    if (body.runsBat === 6) eventParts.push('SIX off the bat');
    else if (body.runsBat === 4) eventParts.push('FOUR off the bat');
    else if (body.runsBat === 0 && !body.wicketType && (!body.extraType || body.extraType === 'none')) {
      eventParts.push('DOT ball (0 runs)');
    } else if (body.runsBat > 0) {
      eventParts.push(`${body.runsBat} run${body.runsBat === 1 ? '' : 's'} off the bat`);
    }
  }

  const contextFlags: string[] = [];
  if (body.isSuperOver) contextFlags.push('SUPER OVER');
  if (body.isPowerplay) contextFlags.push('Powerplay');
  if (body.isFreeHit) contextFlags.push('Free Hit delivery');
  if (body.isWon) contextFlags.push('MATCH-WINNING MOMENT');
  if (body.isAllOut) contextFlags.push('ALL OUT — end of innings');

  const lines = [
    `Match: ${String(body.matchTitle || 'Live Match').slice(0, 100)} (${String(body.format || 'T20').slice(0, 24)})`,
    body.venue ? `Venue: ${String(body.venue).slice(0, 80)}` : '',
    `Innings ${Number(body.innings) || 1}: ${String(body.battingTeam || 'Batting').slice(0, 50)} vs ${String(body.bowlingTeam || 'Bowling').slice(0, 50)}`,
    `Ball: ${String(body.overBallLabel || '0.1').slice(0, 12)}`,
    `Bowler: ${String(body.bowlerName || 'Bowler').slice(0, 64)} to Batter: ${String(body.strikerName || 'Batter').slice(0, 64)}${body.strikerRuns !== undefined && body.strikerBalls !== undefined ? ` (${body.strikerRuns}* off ${body.strikerBalls})` : ''}`,
    `Event: ${eventParts.join(', ') || 'Delivery completed'}`,
    `Score after ball: ${String(body.scoreAfter || '0/0').slice(0, 24)} (${String(body.oversAfter || '0.0').slice(0, 12)} ov), CRR ${Number(body.crr ?? 0).toFixed(2)}`,
    body.target
      ? `Target: ${body.target}${body.runsNeeded !== undefined && body.ballsLeft !== undefined ? `, need ${body.runsNeeded} off ${body.ballsLeft} balls${body.rrr !== undefined ? ` (RRR ${body.rrr.toFixed(2)})` : ''}` : ''}`
      : '',
    contextFlags.length > 0 ? `Situational tags: ${contextFlags.join(' | ')}` : '',
  ];

  return lines.filter(Boolean).join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/admin/promo-video', async (req, res) => {
    try {
      const allowed = await isVerifiedAdminRequest(req.headers.authorization);
      if (!allowed) {
        res.status(403).json({ error: 'Administrator access required.' });
        return;
      }
    } catch {
      res.status(401).json({ error: 'Unable to verify administrator credentials.' });
      return;
    }

    const videoPath = path.resolve(__dirname, 'private', 'cric-arena-promo-4k.mp4');
    if (!fs.existsSync(videoPath)) {
      res.status(404).json({ error: 'Promotional video not found.' });
      return;
    }
    res.type('video/mp4');
    res.setHeader('Cache-Control', 'private, no-store');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', 'attachment; filename="cric-arena-promo-4k.mp4"');
    }
    res.sendFile(videoPath);
  });

  app.post('/api/ai/commentary', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as CommentaryRequestBody;
    if (!body.bowlerName && !body.strikerName && !body.scoreAfter) {
      res.status(400).json({ error: 'Missing ball delivery context.' });
      return;
    }

    const prompt = buildBallPrompt(body);
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an energetic international TV cricket commentator. Write exactly ONE punchy, natural, broadcast-style English commentary sentence (under 220 characters) describing this delivery and match situation. Do not include the over number prefix, quotes, hashtags, emojis, or markdown. Vary phrasing vividly for boundaries, wickets, dots, singles, extras, and tense chases.',
        input: prompt,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const commentary = (interaction.output_text || '')
        .replace(/^["'`]+|["'`]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 275);

      if (!commentary) {
        res.status(502).json({ error: 'Empty commentary response from Gemini.' });
        return;
      }

      res.json({ commentary });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to generate AI commentary.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('400') || message.includes('API_KEY_INVALID')
          ? 400
          : 502;
      res.status(status).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);
  const disableHmr = process.env.DISABLE_HMR === 'true';

  const disableHmrClientPlugin: Plugin = {
    name: 'cric-arena-disable-hmr-ws',
    enforce: 'post',
    transform(code, id) {
      if (!disableHmr) return null;
      if (id.replace(/\\/g, '/').includes('/vite/dist/client/client.mjs')) {
        return {
          code: code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled (DISABLE_HMR=true) */'
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            )
            .replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              'else return;'
            ),
          map: null,
        };
      }
      return null;
    },
  };

  if (!isProd) {
    const vite = await createViteServer({
      plugins: [disableHmrClientPlugin],
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : undefined,
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Cric-Arena server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
