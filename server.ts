import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer, type Plugin } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

  app.get('/cric-arena-promo-4k.mp4', (req, res) => {
    const candidates = [
      path.resolve(__dirname, 'public', 'cric-arena-promo-4k.mp4'),
      path.resolve(__dirname, 'dist', 'cric-arena-promo-4k.mp4'),
    ];
    const videoPath = candidates.find((p) => fs.existsSync(p));
    if (!videoPath) {
      res.status(404).json({ error: 'Promotional video not found.' });
      return;
    }
    res.type('video/mp4');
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
