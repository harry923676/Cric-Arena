import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { formatOvers } from './cricketEngine';
import type {
  MatchDoc,
  OfficialBatterRow,
  OfficialBowlerRow,
  OfficialFoWRow,
  OfficialInningsCard,
  OfficialScorecard,
  PlayerDoc,
  TeamDoc,
} from '../types';

export interface ParsedScorecardUpload {
  sourceName: string;
  sourceType: 'pdf' | 'json';
  dateIso?: string;
  venue?: string;
  city?: string;
  tossTeamName?: string;
  tossDecision?: 'bat' | 'bowl' | '';
  winnerTeamName?: string;
  resultText?: string;
  scorerName?: string;
  playerOfMatch?: string;
  playingSquadByTeam?: Record<string, string[]>;
  scorecard: OfficialScorecard;
  warnings: string[];
}

export interface PdfTextItem {
  x: number;
  y: number;
  text: string;
}

export interface PdfTextRow {
  y: number;
  cols: PdfTextItem[];
  joined: string;
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function oversToBalls(overs: string, ballsPerOver = 6): number {
  const clean = overs.trim();
  const [ovStr, bStr] = clean.split('.');
  return (Number(ovStr) || 0) * ballsPerOver + (Number(bStr) || 0);
}

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return out;
}

async function inflateBytes(raw: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') {
    return null;
  }
  try {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    writer.write(new Uint8Array(raw));
    writer.close();
    const res = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(res);
  } catch {
    // Try raw deflate fallback if zlib header is absent
    try {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(new Uint8Array(raw));
      writer.close();
      const res = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(res);
    } catch {
      return null;
    }
  }
}

function extractStreamSlice(bytes: Uint8Array, bodyStart: number, bodyEnd: number): Uint8Array | null {
  const body = decodeLatin1(bytes.subarray(bodyStart, bodyEnd));
  const streamIdx = body.indexOf('stream');
  if (streamIdx === -1) return null;
  let dataStart = bodyStart + streamIdx + 6;
  if (bytes[dataStart] === 0x0d && bytes[dataStart + 1] === 0x0a) dataStart += 2;
  else if (bytes[dataStart] === 0x0a || bytes[dataStart] === 0x0d) dataStart += 1;

  const endIdx = body.lastIndexOf('endstream');
  if (endIdx === -1) return null;
  let dataEnd = bodyStart + endIdx;
  while (dataEnd > dataStart && (bytes[dataEnd - 1] === 0x0a || bytes[dataEnd - 1] === 0x0d)) {
    dataEnd -= 1;
  }
  return bytes.subarray(dataStart, dataEnd);
}

function parseCmap(cmapText: string): Map<number, string> {
  const map = new Map<number, string>();
  const hexToStr = (hex: string): string => {
    const clean = hex.length % 2 === 1 ? `0${hex}` : hex;
    let s = '';
    for (let i = 0; i < clean.length; i += 4) {
      const code = parseInt(clean.slice(i, i + 4), 16);
      if (!Number.isNaN(code)) s += String.fromCharCode(code);
    }
    if (!s && clean.length === 2) {
      const code = parseInt(clean, 16);
      if (!Number.isNaN(code)) s = String.fromCharCode(code);
    }
    return s;
  };

  for (const bm of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of bm[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      map.set(parseInt(m[1], 16), hexToStr(m[2]));
    }
  }
  for (const bm of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const line of bm[1].split(/\r?\n/)) {
      const t = line.trim();
      const r1 = t.match(/^<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/);
      if (r1) {
        const s = parseInt(r1[1], 16);
        const e = parseInt(r1[2], 16);
        const d = parseInt(r1[3], 16);
        for (let i = s; i <= e; i++) map.set(i, String.fromCharCode(d + (i - s)));
        continue;
      }
      const r2 = t.match(/^<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([\s\S]*?)\]/);
      if (r2) {
        const s = parseInt(r2[1], 16);
        let idx = 0;
        for (const h of r2[3].matchAll(/<([0-9A-Fa-f]+)>/g)) {
          map.set(s + idx, hexToStr(h[1]));
          idx += 1;
        }
      }
    }
  }
  return map;
}

function decodeHexString(hex: string, cmap: Map<number, string>): string {
  const clean = hex.length % 2 === 1 ? `0${hex}` : hex;
  const raw = new Uint8Array(clean.length / 2);
  for (let i = 0; i < raw.length; i++) {
    raw[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  let hasWideKey = false;
  for (const k of cmap.keys()) {
    if (k > 255) {
      hasWideKey = true;
      break;
    }
  }
  if (raw.length % 2 === 0 && (hasWideKey || raw.some((b, idx) => idx % 2 === 0 && b === 0))) {
    let out = '';
    for (let i = 0; i < raw.length; i += 2) {
      const code = (raw[i] << 8) | raw[i + 1];
      out += cmap.get(code) ?? (code >= 32 && code < 127 ? String.fromCharCode(code) : '');
    }
    return out;
  }
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const b = raw[i];
    out += cmap.get(b) ?? (b >= 32 && b < 127 ? String.fromCharCode(b) : '');
  }
  return out;
}

function decodeLiteralPdfString(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\([()\\])/g, '$1');
}

async function extractPdfPageRows(arrayBuffer: ArrayBuffer): Promise<PdfTextRow[][]> {
  const bytes = new Uint8Array(arrayBuffer);
  const fullLatin1 = decodeLatin1(bytes);

  const objects = new Map<number, { start: number; end: number; headerText: string }>();
  const objRegex = /(?:^|[\r\n\s])(\d+)\s+(\d+)\s+obj\b/g;
  for (const m of fullLatin1.matchAll(objRegex)) {
    const num = Number(m[1]);
    const bodyStart = (m.index || 0) + m[0].length;
    const endObjIdx = fullLatin1.indexOf('endobj', bodyStart);
    if (endObjIdx === -1) continue;
    const headerSliceEnd = Math.min(endObjIdx, bodyStart + 1200);
    objects.set(num, {
      start: bodyStart,
      end: endObjIdx,
      headerText: fullLatin1.slice(bodyStart, headerSliceEnd),
    });
  }

  const getObjectStreamText = async (num: number): Promise<string | null> => {
    const obj = objects.get(num);
    if (!obj) return null;
    const raw = extractStreamSlice(bytes, obj.start, obj.end);
    if (!raw) return null;
    const isFlate = /\/FlateDecode\b/.test(obj.headerText);
    const decoded = isFlate ? await inflateBytes(raw) : raw;
    if (!decoded) return null;
    return decodeLatin1(decoded);
  };

  // Build Font obj -> ToUnicode CMap
  const fontCmaps = new Map<number, Map<number, string>>();
  for (const [objNum, obj] of objects.entries()) {
    const tu = obj.headerText.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
    if (!tu) continue;
    const cmapText = await getObjectStreamText(Number(tu[1]));
    if (cmapText) fontCmaps.set(objNum, parseCmap(cmapText));
  }

  // Determine ordered page list
  let pageNums: number[] = [];
  for (const obj of objects.values()) {
    if (/\/Type\s*\/Pages\b/.test(obj.headerText) && /\/Kids\s*\[/.test(obj.headerText)) {
      const km = obj.headerText.match(/\/Kids\s*\[([\s\S]*?)\]/);
      if (km) {
        const kids = Array.from(km[1].matchAll(/(\d+)\s+\d+\s+R/g)).map((x) => Number(x[1]));
        if (kids.length > 0 && kids.every((k) => objects.has(k))) {
          pageNums = kids;
          break;
        }
      }
    }
  }
  if (pageNums.length === 0) {
    for (const [num, obj] of objects.entries()) {
      if (/\/Type\s*\/Page\b/.test(obj.headerText) && !/\/Type\s*\/Pages\b/.test(obj.headerText)) {
        pageNums.push(num);
      }
    }
    pageNums.sort((a, b) => a - b);
  }

  const resolvePageFonts = (pageObjNum: number): Map<string, Map<number, string>> => {
    const pObj = objects.get(pageObjNum);
    const out = new Map<string, Map<number, string>>();
    if (!pObj) return out;
    let resText = fullLatin1.slice(pObj.start, pObj.end);
    const resRef = resText.match(/\/Resources\s+(\d+)\s+\d+\s+R/);
    if (resRef) {
      const rObj = objects.get(Number(resRef[1]));
      if (rObj) resText = fullLatin1.slice(rObj.start, rObj.end);
    }
    let fontDictText = '';
    const inlineFont = resText.match(/\/Font\s*<<([\s\S]*?)>>/);
    if (inlineFont) {
      fontDictText = inlineFont[1];
    } else {
      const fontRef = resText.match(/\/Font\s+(\d+)\s+\d+\s+R/);
      if (fontRef) {
        const fObj = objects.get(Number(fontRef[1]));
        if (fObj) fontDictText = fullLatin1.slice(fObj.start, fObj.end);
      }
    }
    for (const m of fontDictText.matchAll(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/g)) {
      out.set(m[1], fontCmaps.get(Number(m[2])) || new Map());
    }
    return out;
  };

  const pagesRows: PdfTextRow[][] = [];
  for (const pNum of pageNums) {
    const pObj = objects.get(pNum);
    if (!pObj) continue;
    const pText = fullLatin1.slice(pObj.start, pObj.end);
    const fontMap = resolvePageFonts(pNum);

    let contentRefs: number[] = [];
    const singleContent = pText.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
    const arrContent = pText.match(/\/Contents\s*\[([\s\S]*?)\]/);
    if (arrContent) {
      contentRefs = Array.from(arrContent[1].matchAll(/(\d+)\s+\d+\s+R/g)).map((x) => Number(x[1]));
    } else if (singleContent) {
      contentRefs = [Number(singleContent[1])];
    }

    const items: PdfTextItem[] = [];
    for (const cRef of contentRefs) {
      const contentStream = await getObjectStreamText(cRef);
      if (!contentStream) continue;
      let curFont = '';
      let tx = 0;
      let ty = 0;
      for (const bt of contentStream.matchAll(/BT([\s\S]*?)ET/g)) {
        const tokRe =
          /([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm|([-\d.]+)\s+([-\d.]+)\s+Td|\/([A-Za-z0-9_]+)\s+[-\d.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj|\(([^()]*)\)\s*Tj|\[([\s\S]*?)\]\s*TJ/g;
        for (const tok of bt[1].matchAll(tokRe)) {
          if (tok[5] !== undefined && tok[6] !== undefined) {
            tx = Number(tok[5]);
            ty = Number(tok[6]);
          } else if (tok[7] !== undefined && tok[8] !== undefined) {
            tx += Number(tok[7]);
            ty += Number(tok[8]);
          } else if (tok[9] !== undefined) {
            curFont = tok[9];
          } else if (tok[10] !== undefined) {
            const decoded = decodeHexString(tok[10], fontMap.get(curFont) || new Map());
            if (decoded.trim()) items.push({ x: tx, y: ty, text: decoded });
          } else if (tok[11] !== undefined) {
            const decoded = decodeLiteralPdfString(tok[11]);
            if (decoded.trim()) items.push({ x: tx, y: ty, text: decoded });
          } else if (tok[12] !== undefined) {
            let s = '';
            for (const part of tok[12].matchAll(/<([0-9A-Fa-f]+)>|\(([^()]*)\)/g)) {
              if (part[1] !== undefined) s += decodeHexString(part[1], fontMap.get(curFont) || new Map());
              else if (part[2] !== undefined) s += decodeLiteralPdfString(part[2]);
            }
            if (s.trim()) items.push({ x: tx, y: ty, text: s });
          }
        }
      }
    }

    // Group items by Y within 4pt tolerance & merge adjacent single-char fragments
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    const rows: PdfTextRow[] = [];
    for (const item of items) {
      const prev = rows[rows.length - 1];
      if (prev && Math.abs(prev.y - item.y) <= 4.5) {
        prev.cols.push(item);
      } else {
        rows.push({ y: item.y, cols: [item], joined: '' });
      }
    }
    for (const row of rows) {
      row.cols.sort((a, b) => a.x - b.x);
      // Merge tightly adjacent single/short letter fragments (e.g. "T" + "oss")
      // without ever merging separate numeric table columns.
      const merged: PdfTextItem[] = [];
      for (const col of row.cols) {
        const last = merged[merged.length - 1];
        const bothAlphaShort =
          last &&
          col.x - last.x < 40 &&
          last.text.length <= 2 &&
          col.text.length <= 2 &&
          /^[A-Za-z()]+$/.test(last.text) &&
          /^[A-Za-z()]+$/.test(col.text);
        if (bothAlphaShort) {
          last.text += col.text;
        } else {
          merged.push({ ...col });
        }
      }
      row.cols = merged;
      row.joined = merged.map((c) => c.text.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
    }
    pagesRows.push(rows);
  }

  return pagesRows;
}

function cleanPdfSpacing(s: string): string {
  return s
    // Fix PDF font-kerning splits where CricHeroes breaks right after V/Y/T/W/F/ST/etc.
    .replace(/\b([A-Z])\s+(?=[a-z]{2,}\b)/g, (m, ch) =>
      ['V', 'Y', 'T', 'W', 'F', 'P', 'K', 'J', 'G', 'R'].includes(ch) ? ch : m
    )
    .replace(/\bST\s+AR\b/g, 'STAR')
    .replace(/\bT\s+o\s+Bat\b/g, 'To Bat')
    .replace(/\bT\s+o\b/g, 'To')
    .replace(/\bFall of W\s+ickets\b/g, 'Fall of Wickets')
    .replace(/\b(\d+)\s+o\s+v\b/gi, '$1 ov')
    .replace(/,\s*o\s+v\)/gi, ' ov)')
    .replace(/\bo\s+v\)/gi, 'ov)')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseExtrasString(line: string): OfficialInningsCard['extras'] {
  const get = (re: RegExp) => {
    const m = line.match(re);
    return m ? Number(m[1]) || 0 : 0;
  };
  const wides = get(/\bwd\s+(\d+)/i);
  const noBalls = get(/\bnb\s+(\d+)/i);
  const byes = get(/\bb\s+(\d+)/i);
  const legByes = get(/\blb\s+(\d+)/i);
  const penalties = get(/\bp\s+(\d+)/i);
  const explicitTotal = line.match(/\)\s*(\d+)\s*$/);
  const sum = wides + noBalls + byes + legByes + penalties;
  return {
    total: explicitTotal ? Number(explicitTotal[1]) || sum : sum,
    wides,
    noBalls,
    byes,
    legByes,
    penalties,
  };
}

function parseFowString(raw: string): OfficialFoWRow[] {
  const cleaned = cleanPdfSpacing(raw).replace(/,\s*o\s+v\)/gi, ' ov)').replace(/\bo\s+v\)/gi, 'ov)');
  const rows: OfficialFoWRow[] = [];
  const re = /(\d+)-(\d+)\s*\(([^,]+),\s*([\d.]+)\s*ov\)/gi;
  for (const m of cleaned.matchAll(re)) {
    rows.push({
      wicketNumber: Number(m[2]) || rows.length + 1,
      score: Number(m[1]) || 0,
      overLabel: `${m[4]} ov`,
      batterName: m[3].trim(),
    });
  }
  return rows;
}

function normalizeTeamNameDisplay(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function parseCricHeroesInningsPage(
  rows: PdfTextRow[],
  inningsNumber: 1 | 2,
  warnings: string[]
): OfficialInningsCard | null {
  const lines = rows.map((r) => cleanPdfSpacing(r.cols.map((c) => c.text.trim()).join(' | ')));
  const plainLines = rows.map((r) => cleanPdfSpacing(r.cols.map((c) => c.text.trim()).join(' ')));
  const headerIdx = plainLines.findIndex((l) => /\d+\/\d+\s*\([\d.]+\s*Ov\)/i.test(l));
  if (headerIdx === -1) return null;

  const headerLine = lines[headerIdx];
  const scoreMatch = plainLines[headerIdx].match(/^(.+?)\s+(\d+)\/(\d+)\s*\(([\d.]+)\s*Ov\)/i);
  const teamName = scoreMatch ? normalizeTeamNameDisplay(scoreMatch[1]) : `Team ${inningsNumber}`;
  const headerRuns = scoreMatch ? Number(scoreMatch[2]) : 0;
  const headerWickets = scoreMatch ? Number(scoreMatch[3]) : 0;
  const oversFormatted = scoreMatch ? scoreMatch[4] : '0.0';
  const legalBalls = oversToBalls(oversFormatted, 6);

  const captMatch = headerLine.split('|').slice(-1)[0]?.match(/^([^(|]+)\s*\(/);
  const captainName = captMatch ? cleanPdfSpacing(captMatch[1]) : '';

  const batHeaderIdx = plainLines.findIndex((l) => /\bBatsman\b/i.test(l) && /\bStatus\b/i.test(l));
  const extrasIdx = plainLines.findIndex((l) => /Extras:/i.test(l));
  const bowlHeaderIdx = plainLines.findIndex((l) => /\bBowler\b/i.test(l) && /\bEco\b/i.test(l));
  const toBatIdx = plainLines.findIndex((l) => /To\s*Bat:/i.test(l));
  const fowIdx = plainLines.findIndex((l) => /Fall of Wickets/i.test(l));

  // Parse Batting Rows
  const batters: OfficialBatterRow[] = [];
  if (batHeaderIdx !== -1) {
    const endBat = extrasIdx !== -1 ? extrasIdx : bowlHeaderIdx !== -1 ? bowlHeaderIdx : lines.length;
    for (let i = batHeaderIdx + 1; i < endBat; i++) {
      const cells = lines[i]
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length < 7) continue;
      if (!/^\d+$/.test(cells[0])) continue;
      // Trailing 6 numeric cells: R, B, M, 4s, 6s, SR
      const nums = cells.slice(-6);
      if (!nums.every((n) => /^[\d.]+$/.test(n))) continue;
      const runs = Number(nums[0]);
      const balls = Number(nums[1]);
      const fours = Number(nums[3]);
      const sixes = Number(nums[4]);
      const strikeRate = balls > 0 ? Number(((runs / balls) * 100).toFixed(2)) : 0;

      const middle = cells.slice(1, cells.length - 6);
      let name = middle[0] || '';
      const rest: string[] = [];
      for (const tok of middle.slice(1)) {
        if (/^\((?:c|wk|rhb|lhb)\)$/i.test(tok)) continue;
        rest.push(tok);
      }
      // Handle split player name like "Srikanth Y" + "adav"
      if (rest.length > 1 && /^[a-z]/.test(rest[0]) && !/^(c|b|st|lbw|run out|not out|retired|hit wicket)\b/i.test(rest[0])) {
        name = cleanPdfSpacing(`${name} ${rest.shift()}`);
      }
      const dismissal = rest.join(' ').trim() || 'not out';
      const isNotOut = /not\s*out/i.test(dismissal);
      const isRetiredHurt = /retired\s*hurt/i.test(dismissal);
      batters.push({
        name: name.replace(/\s+/g, ' ').trim(),
        dismissal,
        isOut: !isNotOut && !isRetiredHurt,
        isRetiredHurt,
        runs,
        balls,
        fours,
        sixes,
        strikeRate,
      });
    }
  }

  // Parse Extras
  const extras =
    extrasIdx !== -1
      ? parseExtrasString(lines[extrasIdx].replace(/\|/g, ' '))
      : { total: 0, wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0 };

  // Parse Bowling Rows
  const bowlers: OfficialBowlerRow[] = [];
  if (bowlHeaderIdx !== -1) {
    const endBowl = toBatIdx !== -1 ? toBatIdx : fowIdx !== -1 ? fowIdx : lines.length;
    for (let i = bowlHeaderIdx + 1; i < endBowl; i++) {
      const cells = lines[i]
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length < 11) continue;
      if (!/^\d+$/.test(cells[0])) continue;
      // Trailing 10 numeric cells: O, M, R, W, 0s, 4s, 6s, WD, NB, Eco
      const nums = cells.slice(-10);
      if (!nums.every((n) => /^[\d.]+$/.test(n))) continue;
      const nameParts = cells.slice(1, cells.length - 10).filter((t) => !/^\((?:c|wk)\)$/i.test(t));
      const overs = nums[0];
      const balls = oversToBalls(overs, 6);
      const maidens = Number(nums[1]);
      const runs = Number(nums[2]);
      const wickets = Number(nums[3]);
      const dots = Number(nums[4]);
      const fours = Number(nums[5]);
      const sixes = Number(nums[6]);
      const wides = Number(nums[7]);
      const noBalls = Number(nums[8]);
      const economy = balls > 0 ? Number(((runs * 6) / balls).toFixed(2)) : 0;
      bowlers.push({
        name: cleanPdfSpacing(nameParts.join(' ')),
        overs: formatOvers(balls, 6),
        balls,
        maidens,
        runs,
        wickets,
        dots,
        fours,
        sixes,
        wides,
        noBalls,
        economy,
        average: wickets > 0 ? Number((runs / wickets).toFixed(2)) : null,
        bowlingStrikeRate: wickets > 0 ? Number((balls / wickets).toFixed(2)) : null,
      });
    }
  }

  // Parse Did Not Bat
  let didNotBat: string[] = [];
  if (toBatIdx !== -1) {
    const raw = plainLines[toBatIdx]
      .replace(/^.*?To\s*Bat:\s*/i, '')
      .replace(/\s*,\s*/g, ',');
    didNotBat = raw
      .split(',')
      .map((s) => cleanPdfSpacing(s.replace(/\((?:wk|c)\)/gi, '')))
      .filter(Boolean);
  }

  // Parse Fall of Wickets (can wrap across lines after "Fall of Wickets")
  let fallOfWickets: OfficialFoWRow[] = [];
  if (fowIdx !== -1) {
    const fowBlob = plainLines.slice(fowIdx + 1).join(' ');
    fallOfWickets = parseFowString(fowBlob);
  }

  const battingRunsSum = batters.reduce((s, b) => s + b.runs, 0);
  if (battingRunsSum + extras.total !== headerRuns) {
    warnings.push(
      `Innings ${inningsNumber} (${teamName}): batter runs (${battingRunsSum}) + extras (${extras.total}) = ${battingRunsSum + extras.total}, but header total is ${headerRuns}. Please review before saving.`
    );
  }
  if (batters.length === 0) {
    warnings.push(`Innings ${inningsNumber} (${teamName}): no batting rows detected.`);
  }
  if (bowlers.length === 0) {
    warnings.push(`Innings ${inningsNumber} (${teamName}): no bowling rows detected.`);
  }

  return {
    innings: inningsNumber,
    teamId: '',
    teamName,
    captainName,
    runs: headerRuns,
    wickets: headerWickets,
    legalBalls,
    oversFormatted: formatOvers(legalBalls, 6),
    runRate: legalBalls > 0 ? Number(((headerRuns * 6) / legalBalls).toFixed(2)) : 0,
    extras,
    batters,
    bowlers,
    fallOfWickets,
    didNotBat,
  };
}

function parsePlayingSquadPage(rows: PdfTextRow[]): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const lines = rows.map((r) => {
    const rawCols = r.cols.map((c) => cleanPdfSpacing(c.text));
    // Rejoin split single-letter tokens like ["V", "ishnu"] -> ["Vishnu"]
    const joinedCols: string[] = [];
    for (const tok of rawCols) {
      const prev = joinedCols[joinedCols.length - 1];
      if (prev && /^[A-Z]$/.test(prev) && /^[a-z]{2,}/.test(tok)) {
        joinedCols[joinedCols.length - 1] = `${prev}${tok}`;
      } else if (prev === 'ST' && tok === 'AR') {
        joinedCols[joinedCols.length - 1] = 'STAR';
      } else {
        joinedCols.push(tok);
      }
    }
    return joinedCols;
  });
  const headerIdx = lines.findIndex((cols) => cols.length === 2 && !cols.some((c) => /^\d+$/.test(c)) && !/Playing Squad/i.test(cols.join(' ')));
  if (headerIdx === -1) return result;
  const team1 = lines[headerIdx][0].trim();
  const team2 = lines[headerIdx][1].trim();
  result[team1] = [];
  result[team2] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = lines[i].filter(Boolean);
    if (cols.length >= 3 && /^\d+$/.test(cols[0])) {
      const stripRole = (name: string) =>
        cleanPdfSpacing(name.replace(/\(\s*(?:C|WK|12th Man)\s*\)/gi, ''));
      result[team1].push(stripRole(cols[1]));
      result[team2].push(stripRole(cols.slice(2).join(' ')));
    }
  }
  return result;
}

export async function parseScorecardPdfFile(file: File): Promise<ParsedScorecardUpload> {
  const buffer = await file.arrayBuffer();
  const pages = await extractPdfPageRows(buffer);
  if (pages.length < 2) {
    throw new Error('Could not read pages from this PDF. Please upload a valid CricHeroes scorecard PDF or JSON file.');
  }

  const warnings: string[] = [];
  const page1Text = pages[0].map((r) => cleanPdfSpacing(r.joined)).join('\n');

  const tossMatch = page1Text.match(/Toss\s+(.+?)\s+opt\s+to\s+(field|bowl|bat)/i);
  const tossTeamName = tossMatch ? tossMatch[1].trim() : '';
  const tossDecision: 'bat' | 'bowl' | '' = tossMatch
    ? /bat/i.test(tossMatch[2])
      ? 'bat'
      : 'bowl'
    : '';

  const resultMatch =
    page1Text.match(/^Result\s+([^\n]+)/im) ||
    page1Text.match(/\bResult\s+([A-Za-z0-9\s()]+?\s+won\s+by\s+[^\n]+|Match\s+tied[^\n]*|No\s+result[^\n]*)/i);
  const resultText = resultMatch ? resultMatch[1].replace(/\s*\|\s*/g, ' ').trim() : '';
  const winnerMatch = resultText.match(/^(.+?)\s+won\s+by\b/i);
  const winnerTeamName = winnerMatch ? winnerMatch[1].trim() : '';

  const dateMatch = page1Text.match(/(\d{4}-\d{2}-\d{2})/);
  const dateIso = dateMatch ? dateMatch[1] : undefined;

  const groundMatch = page1Text.match(/Ground\s+([^,\n]+)/i);
  const venue = groundMatch ? groundMatch[1].trim() : undefined;

  const cityMatch = page1Text.match(/([A-Za-z\s]+\([A-Za-z\s]+\))/);
  const city = cityMatch ? cleanPdfSpacing(cityMatch[1]) : undefined;

  const scorerMatch = page1Text.match(/\b1\s+([A-Za-z][A-Za-z\s.'()-]{1,40}?)\s+Scorer\b/i);
  const scorerName = scorerMatch ? scorerMatch[1].trim() : '';

  // Detect innings pages (pages containing batting table header)
  const inningsPages = pages
    .slice(1)
    .filter((p) => p.some((r) => /Batsman/i.test(r.joined) && /Status/i.test(r.joined)));

  if (inningsPages.length < 2) {
    throw new Error(
      `Found ${inningsPages.length} innings scorecard page(s) in "${file.name}". Expected 2 innings pages (CricHeroes clean PDF format). You can also upload a JSON scorecard.`
    );
  }

  const inn1 = parseCricHeroesInningsPage(inningsPages[0], 1, warnings);
  const inn2 = parseCricHeroesInningsPage(inningsPages[1], 2, warnings);
  if (!inn1 || !inn2) {
    throw new Error('Unable to parse batting/bowling innings tables from the uploaded PDF.');
  }

  // Optional playing squad page
  const squadPage = pages.find((p) => p.some((r) => /Playing Squad/i.test(r.joined)));
  const playingSquadByTeam = squadPage ? parsePlayingSquadPage(squadPage) : undefined;

  const parsed: ParsedScorecardUpload = {
    sourceName: file.name,
    sourceType: 'pdf',
    dateIso,
    venue,
    city,
    tossTeamName,
    tossDecision,
    winnerTeamName,
    resultText,
    scorerName,
    playingSquadByTeam,
    scorecard: {
      source: `Uploaded PDF (${file.name})`,
      innings1: inn1,
      innings2: inn2,
    },
    warnings,
  };

  parsed.playerOfMatch = computePotmFromOfficial(parsed.scorecard, parsed.winnerTeamName);
  return parsed;
}

export async function parseScorecardJsonFile(file: File): Promise<ParsedScorecardUpload> {
  const rawText = await file.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error('Invalid JSON file. Please check formatting and try again.');
  }

  const sc = (json.officialScorecard || json.scorecard || json) as Partial<OfficialScorecard>;
  if (!sc?.innings1 || !sc?.innings2 || !Array.isArray(sc.innings1.batters) || !Array.isArray(sc.innings2.batters)) {
    throw new Error('JSON must contain officialScorecard with innings1 and innings2 batting/bowling arrays.');
  }

  const normalizeInn = (inn: OfficialInningsCard, num: 1 | 2): OfficialInningsCard => {
    const legalBalls =
      typeof inn.legalBalls === 'number' && inn.legalBalls >= 0
        ? inn.legalBalls
        : oversToBalls(inn.oversFormatted || '0.0', 6);
    const extras = {
      wides: Number(inn.extras?.wides) || 0,
      noBalls: Number(inn.extras?.noBalls) || 0,
      byes: Number(inn.extras?.byes) || 0,
      legByes: Number(inn.extras?.legByes) || 0,
      penalties: Number(inn.extras?.penalties) || 0,
      total: 0,
    };
    extras.total =
      Number(inn.extras?.total) || extras.wides + extras.noBalls + extras.byes + extras.legByes + extras.penalties;
    const runs = Number(inn.runs) || 0;
    const wickets = Math.max(0, Math.min(10, Number(inn.wickets) || 0));
    return {
      innings: num,
      teamId: String(inn.teamId || ''),
      teamName: String(inn.teamName || `Team ${num}`),
      captainName: String(inn.captainName || ''),
      runs,
      wickets,
      legalBalls,
      oversFormatted: formatOvers(legalBalls, 6),
      runRate: legalBalls > 0 ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0,
      extras,
      batters: (inn.batters || []).map((b) => ({
        name: String(b.name || 'Batter'),
        dismissal: String(b.dismissal || 'not out'),
        isOut: Boolean(b.isOut),
        isRetiredHurt: Boolean(b.isRetiredHurt),
        runs: Number(b.runs) || 0,
        balls: Number(b.balls) || 0,
        fours: Number(b.fours) || 0,
        sixes: Number(b.sixes) || 0,
        strikeRate: Number(b.balls) > 0 ? Number((((Number(b.runs) || 0) / Number(b.balls)) * 100).toFixed(2)) : 0,
      })),
      bowlers: (inn.bowlers || []).map((bw) => {
        const balls = typeof bw.balls === 'number' ? bw.balls : oversToBalls(bw.overs || '0.0', 6);
        const runsC = Number(bw.runs) || 0;
        const wk = Number(bw.wickets) || 0;
        return {
          name: String(bw.name || 'Bowler'),
          overs: formatOvers(balls, 6),
          balls,
          maidens: Number(bw.maidens) || 0,
          runs: runsC,
          wickets: wk,
          dots: Number(bw.dots) || 0,
          fours: Number(bw.fours) || 0,
          sixes: Number(bw.sixes) || 0,
          wides: Number(bw.wides) || 0,
          noBalls: Number(bw.noBalls) || 0,
          economy: balls > 0 ? Number(((runsC * 6) / balls).toFixed(2)) : 0,
          average: wk > 0 ? Number((runsC / wk).toFixed(2)) : null,
          bowlingStrikeRate: wk > 0 ? Number((balls / wk).toFixed(2)) : null,
        };
      }),
      fallOfWickets: Array.isArray(inn.fallOfWickets) ? inn.fallOfWickets : [],
      didNotBat: Array.isArray(inn.didNotBat) ? inn.didNotBat : [],
    };
  };

  const innings1 = normalizeInn(sc.innings1, 1);
  const innings2 = normalizeInn(sc.innings2, 2);
  const scorecard: OfficialScorecard = {
    source: typeof sc.source === 'string' && sc.source.trim() ? sc.source : `Uploaded JSON (${file.name})`,
    innings1,
    innings2,
  };
  const resultText = typeof json.resultText === 'string' ? json.resultText : '';
  const winnerMatch = resultText.match(/^(.+?)\s+won\s+by\b/i);
  const winnerTeamName =
    typeof json.winnerTeamName === 'string'
      ? json.winnerTeamName
      : winnerMatch
      ? winnerMatch[1].trim()
      : '';

  return {
    sourceName: file.name,
    sourceType: 'json',
    dateIso: typeof json.dateIso === 'string' ? json.dateIso : undefined,
    venue: typeof json.venue === 'string' ? json.venue : undefined,
    city: typeof json.city === 'string' ? json.city : undefined,
    tossTeamName: typeof json.tossTeamName === 'string' ? json.tossTeamName : undefined,
    tossDecision: json.tossDecision === 'bat' || json.tossDecision === 'bowl' ? json.tossDecision : '',
    winnerTeamName,
    resultText,
    scorerName: typeof json.scorerName === 'string' ? json.scorerName : '',
    playerOfMatch:
      typeof json.playerOfMatch === 'string' && json.playerOfMatch.trim()
        ? json.playerOfMatch.trim()
        : computePotmFromOfficial(scorecard, winnerTeamName),
    scorecard,
    warnings: [],
  };
}

export async function parseScorecardFile(file: File): Promise<ParsedScorecardUpload> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.json') || file.type === 'application/json') {
    return parseScorecardJsonFile(file);
  }
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return parseScorecardPdfFile(file);
  }
  throw new Error('Unsupported file format. Please upload a .pdf (CricHeroes official scorecard) or .json file.');
}

export function computePotmFromOfficial(scorecard: OfficialScorecard, winnerTeamNameOrId?: string): string {
  const scores = new Map<string, number>();
  const add = (name: string, pts: number) => scores.set(name, (scores.get(name) || 0) + pts);
  const winNorm = norm(winnerTeamNameOrId || '');

  const tally = (inn: OfficialInningsCard) => {
    const isWinTeam =
      Boolean(winNorm) && (norm(inn.teamName) === winNorm || norm(inn.teamId) === winNorm);
    const batMult = isWinTeam ? 1.15 : 1.0;
    const bowlMult = !isWinTeam ? 1.15 : 1.0;
    for (const bt of inn.batters) {
      let p = bt.runs * 1.0 + bt.fours * 1 + bt.sixes * 2;
      if (bt.runs >= 50) p += 12;
      if (bt.runs >= 30) p += 6;
      if (bt.balls >= 10 && (bt.runs / bt.balls) * 100 >= 150) p += 6;
      add(bt.name, p * batMult);
    }
    for (const bw of inn.bowlers) {
      const econ = bw.balls > 0 ? (bw.runs * 6) / bw.balls : 99;
      let p = bw.wickets * 25 + bw.maidens * 8;
      if (bw.wickets >= 3) p += 10;
      if (bw.wickets >= 4) p += 8;
      if (bw.balls >= 12 && econ <= 5.5) p += 10;
      else if (bw.balls >= 12 && econ <= 7) p += 5;
      add(bw.name, p * bowlMult);
    }
  };

  tally(scorecard.innings1);
  tally(scorecard.innings2);

  let bestName = '';
  let bestScore = -1;
  for (const [nm, pts] of scores.entries()) {
    if (pts > bestScore) {
      bestScore = pts;
      bestName = nm;
    }
  }
  return bestName;
}

export function resolveTeamIdFromName(name: string | undefined, match: MatchDoc): string {
  const n = norm(name || '');
  if (!n) return '';
  if (n === norm(match.teamAName || '') || n === norm(match.teamAShort || '')) return match.teamAId;
  if (n === norm(match.teamBName || '') || n === norm(match.teamBShort || '')) return match.teamBId;
  if (n.includes(norm(match.teamAName || '___'))) return match.teamAId;
  if (n.includes(norm(match.teamBName || '___'))) return match.teamBId;
  return '';
}

export function autoMatchFixture(parsed: ParsedScorecardUpload, matches: MatchDoc[]): MatchDoc | null {
  const t1 = norm(parsed.scorecard.innings1.teamName);
  const t2 = norm(parsed.scorecard.innings2.teamName);
  if (!t1 || !t2) return null;

  const candidates = matches.filter((m) => {
    const a = norm(m.teamAName || m.teamAShort || '');
    const b = norm(m.teamBName || m.teamBShort || '');
    return (t1 === a && t2 === b) || (t1 === b && t2 === a);
  });
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  if (parsed.dateIso) {
    const byDate = candidates.find((m) => (m.scheduledAt || '').startsWith(parsed.dateIso!));
    if (byDate) return byDate;
  }
  // Prefer incomplete / missed match first
  return candidates.find((m) => m.status !== 'completed') || candidates[0];
}

function findPlayerIdByName(name: string, teamPlayers: PlayerDoc[]): string | null {
  const target = norm(name);
  if (!target) return null;
  const exact = teamPlayers.find((p) => norm(p.name) === target);
  if (exact) return exact.id;
  // Compact alphanumeric fallback (e.g. "UK 07" vs "UK07", "Cep-10" vs "Cep10")
  const compact = target.replace(/\s+/g, '');
  const byCompact = teamPlayers.find((p) => norm(p.name).replace(/\s+/g, '') === compact);
  if (byCompact) return byCompact.id;
  return null;
}

export interface SaveScorecardOptions {
  resultText: string;
  winnerTeamId: string;
  tossWinnerId: string;
  tossDecision: 'bat' | 'bowl' | '';
  playerOfMatch: string;
  scorerName: string;
  updatePlayerStats: boolean;
}

export async function saveUploadedScorecardToFirestore(
  match: MatchDoc,
  parsed: ParsedScorecardUpload,
  allMatches: MatchDoc[],
  allPlayers: PlayerDoc[],
  _allTeams: TeamDoc[],
  opts: SaveScorecardOptions
): Promise<{ playersUpdated: number }> {
  const ballsPerOver = match.ballsPerOver || 6;
  const i1TeamId =
    parsed.scorecard.innings1.teamId ||
    resolveTeamIdFromName(parsed.scorecard.innings1.teamName, match) ||
    match.teamAId;
  const i2TeamId =
    parsed.scorecard.innings2.teamId ||
    resolveTeamIdFromName(parsed.scorecard.innings2.teamName, match) ||
    (i1TeamId === match.teamAId ? match.teamBId : match.teamAId);

  const finalizeInn = (inn: OfficialInningsCard, teamId: string): OfficialInningsCard => {
    const teamDisplay =
      teamId === match.teamAId
        ? match.teamAName || inn.teamName
        : teamId === match.teamBId
        ? match.teamBName || inn.teamName
        : inn.teamName;
    const oversFmt = formatOvers(inn.legalBalls, ballsPerOver);
    const extrasTotal =
      inn.extras.wides + inn.extras.noBalls + inn.extras.byes + inn.extras.legByes + inn.extras.penalties;
    return {
      ...inn,
      teamId,
      teamName: teamDisplay,
      oversFormatted: oversFmt,
      runRate: inn.legalBalls > 0 ? Number(((inn.runs / inn.legalBalls) * ballsPerOver).toFixed(2)) : 0,
      extras: { ...inn.extras, total: extrasTotal },
    };
  };

  const i1 = finalizeInn(parsed.scorecard.innings1, i1TeamId);
  const i2 = finalizeInn(parsed.scorecard.innings2, i2TeamId);
  const officialScorecard: OfficialScorecard = {
    source: parsed.scorecard.source || 'Official Scorecard',
    innings1: i1,
    innings2: i2,
  };

  const teamAPlayers = allPlayers.filter((p) => p.teamId === match.teamAId);
  const teamBPlayers = allPlayers.filter((p) => p.teamId === match.teamBId);

  const resolveSquadIds = (teamId: string, squadPlayers: PlayerDoc[], fallbackInn: OfficialInningsCard) => {
    if (parsed.playingSquadByTeam) {
      const teamLabel = teamId === match.teamAId ? match.teamAName || '' : match.teamBName || '';
      const entry = Object.entries(parsed.playingSquadByTeam).find(
        ([k]) => norm(k) === norm(teamLabel) || norm(k) === norm(fallbackInn.teamName)
      );
      if (entry) {
        const ids = entry[1]
          .map((nm) => findPlayerIdByName(nm, squadPlayers))
          .filter((id): id is string => Boolean(id));
        if (ids.length > 0) return ids.slice(0, 15);
      }
    }
    const existing = teamId === match.teamAId ? match.playingXIA : match.playingXIB;
    return existing && existing.length > 0 ? existing.slice(0, 15) : [];
  };

  const playingXIA = resolveSquadIds(match.teamAId, teamAPlayers, i1.teamId === match.teamAId ? i1 : i2);
  const playingXIB = resolveSquadIds(match.teamBId, teamBPlayers, i1.teamId === match.teamBId ? i1 : i2);

  const activeNames = Array.from(
    new Set([
      ...i1.batters.map((b) => b.name),
      ...i2.batters.map((b) => b.name),
      ...i1.bowlers.map((b) => b.name),
      ...i2.bowlers.map((b) => b.name),
      ...i1.didNotBat,
      ...i2.didNotBat,
    ])
  ).slice(0, 30);

  const summary = {
    ...(match.summary || {}),
    innings1Score: `${i1.runs}/${i1.wickets}`,
    innings1Overs: i1.oversFormatted,
    innings2Score: `${i2.runs}/${i2.wickets}`,
    innings2Overs: i2.oversFormatted,
    currentScore: `${i2.runs}/${i2.wickets}`,
    currentOvers: i2.oversFormatted,
    battingShort: i2.teamName,
    target: i1.runs + 1,
    innings1Runs: i1.runs,
    innings1Balls: i1.legalBalls,
    innings1Wickets: i1.wickets,
    innings1OversQuota: match.oversLimit || 15,
    innings1AllOut: i1.wickets >= 10,
    innings2Runs: i2.runs,
    innings2Balls: i2.legalBalls,
    innings2Wickets: i2.wickets,
    innings2OversQuota: match.oversLimit || 15,
    innings2AllOut: i2.wickets >= 10,
    innings1TeamId: i1.teamId,
    innings2TeamId: i2.teamId,
    isDlsRevised: false,
    hasSuperOver: false,
  };

  const batch = writeBatch(db);
  batch.update(doc(db, 'matches', match.id), {
    status: 'completed',
    ...(parsed.city ? { city: parsed.city.slice(0, 64) } : {}),
    tossWinnerId: opts.tossWinnerId.trim().slice(0, 128),
    tossDecision: opts.tossDecision,
    winnerTeamId: opts.winnerTeamId.trim().slice(0, 128),
    resultText: opts.resultText.trim().slice(0, 160),
    playerOfMatch: opts.playerOfMatch.trim().slice(0, 80),
    scorerName: opts.scorerName.trim().slice(0, 64),
    summary,
    officialScorecard,
    activePlayers: activeNames,
    playingXIA,
    playingXIB,
    updatedAt: serverTimestamp(),
  });

  let playersUpdated = 0;
  if (opts.updatePlayerStats) {
    // Recompute exact career totals idempotently for players of both teams across all completed official scorecards in the same tournament (or matching this match)
    const affectedTeamIds = new Set([match.teamAId, match.teamBId]);
    const affectedPlayers = allPlayers.filter((p) => affectedTeamIds.has(p.teamId));

    const relevantMatches: Array<{ id: string; card: OfficialScorecard; playingIds: string[] }> = [];
    for (const m of allMatches) {
      if (m.id === match.id) continue;
      if (match.tournamentId && m.tournamentId !== match.tournamentId) continue;
      if (!match.tournamentId && m.teamAId !== match.teamAId && m.teamBId !== match.teamBId && m.teamAId !== match.teamBId && m.teamBId !== match.teamAId) continue;
      if (m.status === 'completed' && m.officialScorecard) {
        relevantMatches.push({
          id: m.id,
          card: m.officialScorecard,
          playingIds: [...(m.playingXIA || []), ...(m.playingXIB || [])],
        });
      }
    }
    relevantMatches.push({
      id: match.id,
      card: officialScorecard,
      playingIds: [...playingXIA, ...playingXIB],
    });

    interface CareerAcc {
      matches: number;
      inningsBatted: number;
      notOuts: number;
      runs: number;
      ballsFaced: number;
      fours: number;
      sixes: number;
      fifties: number;
      hundreds: number;
      highestScore: number;
      wickets: number;
      runsConceded: number;
      ballsBowled: number;
      bestBowlingWickets: number;
      bestBowlingRuns: number;
    }

    const accByPid = new Map<string, CareerAcc>();
    for (const p of affectedPlayers) {
      accByPid.set(p.id, {
        matches: 0,
        inningsBatted: 0,
        notOuts: 0,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        fifties: 0,
        hundreds: 0,
        highestScore: 0,
        wickets: 0,
        runsConceded: 0,
        ballsBowled: 0,
        bestBowlingWickets: 0,
        bestBowlingRuns: 0,
      });
    }

    for (const rm of relevantMatches) {
      const participants = new Set<string>();
      for (const pid of rm.playingIds) {
        if (accByPid.has(pid)) participants.add(pid);
      }

      for (const inn of [rm.card.innings1, rm.card.innings2]) {
        const oppTeamId =
          inn.innings === 1 ? rm.card.innings2.teamId : rm.card.innings1.teamId;

        if (affectedTeamIds.has(inn.teamId)) {
          const innTeamPlayers = affectedPlayers.filter((p) => p.teamId === inn.teamId);
          for (const bt of inn.batters) {
            const pid = findPlayerIdByName(bt.name, innTeamPlayers);
            if (!pid) continue;
            participants.add(pid);
            const rec = accByPid.get(pid);
            if (!rec) continue;
            rec.inningsBatted += 1;
            if (!bt.isOut || bt.isRetiredHurt) rec.notOuts += 1;
            rec.runs += bt.runs;
            rec.ballsFaced += bt.balls;
            rec.fours += bt.fours;
            rec.sixes += bt.sixes;
            if (bt.runs >= 100) rec.hundreds += 1;
            else if (bt.runs >= 50) rec.fifties += 1;
            if (bt.runs > rec.highestScore) rec.highestScore = bt.runs;
          }
        }

        if (affectedTeamIds.has(oppTeamId)) {
          const bowlTeamPlayers = affectedPlayers.filter((p) => p.teamId === oppTeamId);
          for (const bw of inn.bowlers) {
            const pid = findPlayerIdByName(bw.name, bowlTeamPlayers);
            if (!pid) continue;
            participants.add(pid);
            const rec = accByPid.get(pid);
            if (!rec) continue;
            rec.wickets += bw.wickets;
            rec.runsConceded += bw.runs;
            rec.ballsBowled += bw.balls;
            const isBetter =
              bw.wickets > rec.bestBowlingWickets ||
              (bw.wickets === rec.bestBowlingWickets && bw.wickets > 0 && bw.runs < rec.bestBowlingRuns) ||
              (rec.bestBowlingWickets === 0 && bw.wickets === 0 && bw.runs < (rec.bestBowlingRuns || Infinity));
            if (isBetter) {
              rec.bestBowlingWickets = bw.wickets;
              rec.bestBowlingRuns = bw.runs;
            }
          }
        }
      }

      for (const pid of participants) {
        const rec = accByPid.get(pid);
        if (rec) rec.matches += 1;
      }
    }

    for (const [pid, rec] of accByPid.entries()) {
      batch.update(doc(db, 'players', pid), {
        matches: rec.matches,
        inningsBatted: rec.inningsBatted,
        notOuts: rec.notOuts,
        runs: rec.runs,
        ballsFaced: rec.ballsFaced,
        fours: rec.fours,
        sixes: rec.sixes,
        fifties: rec.fifties,
        hundreds: rec.hundreds,
        highestScore: rec.highestScore,
        wickets: rec.wickets,
        runsConceded: rec.runsConceded,
        ballsBowled: rec.ballsBowled,
        bestBowlingWickets: rec.bestBowlingWickets,
        bestBowlingRuns: rec.bestBowlingRuns,
      });
      playersUpdated += 1;
    }
  }

  await batch.commit();
  return { playersUpdated };
}
