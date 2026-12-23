import type {
  BallEventDoc,
  BatterLine,
  BowlerLine,
  ComputedInnings,
  FallOfWicket,
  MatchDoc,
  OverSummary,
  PartnershipLine,
  PhaseSplit,
  PlayerDoc,
  PointsRow,
  StickerKey,
  TeamDoc,
} from '../types';

export function formatOvers(legalBalls: number, ballsPerOver = 6): string {
  const completedOvers = Math.floor(legalBalls / ballsPerOver);
  const rem = legalBalls % ballsPerOver;
  return `${completedOvers}.${rem}`;
}

export function oversToDecimal(legalBalls: number, ballsPerOver = 6): number {
  return legalBalls / ballsPerOver;
}

export function formatNrr(nrr: number): string {
  return `${nrr >= 0 ? '+' : ''}${nrr.toFixed(3)}`;
}

export function isDismissalCreditedToBowler(wicketType?: string): boolean {
  if (!wicketType) return false;
  return (
    wicketType !== 'Run Out' &&
    wicketType !== 'Timed Out' &&
    wicketType !== 'Retired Out' &&
    wicketType !== 'Retired Hurt' &&
    wicketType !== 'Obstructing the Field'
  );
}

/**
 * Cric-Arena Law 21.19: On a Free Hit delivery, a batter can only be dismissed by
 * Run Out, Obstructing the Field, or Hit the Ball Twice.
 */
export function isDismissalAllowedOnFreeHit(wicketType?: string): boolean {
  if (!wicketType) return false;
  return (
    wicketType === 'Run Out' ||
    wicketType === 'Obstructing the Field' ||
    wicketType === 'Hit the Ball Twice' ||
    wicketType === 'Retired Hurt'
  );
}

export function formatBallBadge(ev: BallEventDoc): string {
  if (ev.wicketType && ev.wicketType !== 'Retired Hurt') {
    return ev.runsBat > 0 ? `${ev.runsBat}+W` : 'W';
  }
  if (ev.extraType === 'wide') {
    return ev.extraRuns > 1 ? `Wd+${ev.extraRuns - 1}` : 'Wd';
  }
  if (ev.extraType === 'noball') {
    const total = ev.runsBat + Math.max(0, ev.extraRuns - 1);
    return total > 0 ? `Nb+${total}` : 'Nb';
  }
  if (ev.extraType === 'bye') return `${ev.extraRuns}B`;
  if (ev.extraType === 'legbye') return `${ev.extraRuns}LB`;
  if (ev.extraType === 'penalty') return `P+${ev.penaltyRuns || ev.extraRuns}`;
  return String(ev.runsBat);
}

export function generateAutoCommentary(ev: Omit<BallEventDoc, 'id' | 'createdAt' | 'recordedBy'>): string {
  const bowler = ev.bowlerName || 'Bowler';
  const batter = ev.strikerName || 'Batter';
  if (ev.wicketType && ev.wicketType !== 'Retired Hurt') {
    const detail = ev.fielderName ? ` (${ev.wicketType}, ${ev.fielderName})` : ` (${ev.wicketType})`;
    return `OUT! ${bowler} strikes — ${ev.dismissedPlayerName || batter} departs${detail}.`;
  }
  if (ev.extraType === 'wide') {
    return `Wide ball from ${bowler}, ${ev.extraRuns} extra run${ev.extraRuns > 1 ? 's' : ''} added.`;
  }
  if (ev.extraType === 'noball') {
    return `No-ball! Free hit coming up. ${ev.runsBat > 0 ? `${batter} adds ${ev.runsBat} off the bat.` : 'Extra run awarded.'}`;
  }
  if (ev.extraType === 'bye' || ev.extraType === 'legbye') {
    return `${ev.extraRuns} ${ev.extraType === 'bye' ? 'bye' : 'leg bye'}${ev.extraRuns > 1 ? 's' : ''} taken by ${batter}.`;
  }
  if (ev.runsBat === 6) return `SIX! ${batter} launches ${bowler} cleanly over the boundary rope!`;
  if (ev.runsBat === 4) return `FOUR! Crisp timing from ${batter}, racing across the outfield off ${bowler}.`;
  if (ev.runsBat === 0) return `Dot ball. ${bowler} keeps it tight to ${batter}.`;
  return `${batter} works ${bowler} for ${ev.runsBat} run${ev.runsBat > 1 ? 's' : ''}.`;
}

export function detectStickerForEvent(
  ev: BallEventDoc,
  prevComputed: ComputedInnings,
  newComputed: ComputedInnings,
  isMatchWon = false
): StickerKey | '' {
  if (isMatchWon) return 'MATCH_WON';
  if (ev.isSuperOver && prevComputed.legalBalls === 0) return 'SUPER_OVER';
  if (ev.wicketType && ev.wicketType !== 'Retired Hurt') {
    const bowlerEvents = newComputed.activeEvents.filter(
      (e) =>
        e.isLegal &&
        e.bowlerName === ev.bowlerName &&
        e.extraType !== 'wide' &&
        e.extraType !== 'noball'
    );
    const last3 = bowlerEvents.slice(-3);
    if (
      last3.length === 3 &&
      last3.every((e) => Boolean(e.wicketType) && isDismissalCreditedToBowler(e.wicketType))
    ) {
      return 'HAT_TRICK';
    }
    return 'WICKET';
  }

  const prevBat = prevComputed.batters.find((b) => b.name === ev.strikerName)?.runs || 0;
  const newBat = newComputed.batters.find((b) => b.name === ev.strikerName)?.runs || 0;
  if (prevBat < 100 && newBat >= 100) return 'CENTURY';
  if (prevBat < 50 && newBat >= 50) return 'HALF_CENTURY';

  const prevCompletedOvers = prevComputed.overs.filter((o) => o.balls.filter((b) => b.isLegal).length >= 6).length;
  const latestOver = newComputed.overs[newComputed.overs.length - 1];
  const curCompletedOvers = newComputed.overs.filter((o) => o.balls.filter((b) => b.isLegal).length >= 6).length;
  if (latestOver && curCompletedOvers > prevCompletedOvers && latestOver.isMaiden && ev.isLegal) {
    return 'MAIDEN_OVER';
  }

  if (ev.extraType === 'noball') return 'FREE_HIT';
  if (ev.runsBat === 6) return 'SIX';
  if (ev.runsBat === 4) return 'FOUR';
  if (ev.isLegal && ev.runsBat === 0 && ev.extraRuns === 0 && !ev.penaltyRuns) return 'DOT_BALL';
  return '';
}

export function buildActivePlayersList(
  match: Pick<MatchDoc, 'playingXIA' | 'playingXIB' | 'activePlayers'>,
  events: BallEventDoc[],
  extraNames: string[] = []
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const push = (raw?: string) => {
    const clean = (raw || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key) || ordered.length >= 30) return;
    seen.add(key);
    ordered.push(clean);
  };
  for (const n of extraNames) push(n);
  for (const e of events) {
    if (e.isUndone) continue;
    push(e.strikerName);
    push(e.nonStrikerName);
    push(e.bowlerName);
    push(e.nextBatterName);
  }
  for (const n of match.playingXIA || []) push(n);
  for (const n of match.playingXIB || []) push(n);
  for (const n of match.activePlayers || []) push(n);
  return ordered.slice(0, 30);
}

export function computeInningsState(
  allEvents: BallEventDoc[],
  inningsNumber: number,
  options: {
    oversLimit?: number;
    ballsPerOver?: number;
    powerplayOvers?: number;
    defaultStriker?: string;
    defaultNonStriker?: string;
    defaultBowler?: string;
  } = {}
): ComputedInnings {
  const bpo = options.ballsPerOver || 6;
  const oversLimit = options.oversLimit || 20;
  const ppOvers =
    typeof options.powerplayOvers === 'number'
      ? Math.max(0, options.powerplayOvers)
      : oversLimit <= 6
      ? Math.min(2, oversLimit)
      : oversLimit <= 10
      ? 3
      : oversLimit <= 20
      ? 6
      : 10;

  const activeEvents = allEvents
    .filter((e) => e.innings === inningsNumber && !e.isUndone)
    .sort((a, b) => a.sequence - b.sequence);

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let wides = 0;
  let noBalls = 0;
  let byes = 0;
  let legByes = 0;
  let penalties = 0;
  let boundaryRuns = 0;
  let legalDotBalls = 0;
  let isNextBallFreeHit = false;
  let isSuperOver = false;

  const batterMap = new Map<string, BatterLine>();
  const bowlerMap = new Map<string, BowlerLine>();
  const fallOfWickets: FallOfWicket[] = [];
  const partnerships: PartnershipLine[] = [];
  const overMap = new Map<number, OverSummary>();
  const shots: ComputedInnings['shots'] = [];
  const pitchPoints: ComputedInnings['pitchPoints'] = [];

  let currentStrikerName = options.defaultStriker || '';
  let currentStrikerId = '';
  let currentNonStrikerName = options.defaultNonStriker || '';
  let currentNonStrikerId = '';
  let currentBowlerName = options.defaultBowler || '';
  let currentBowlerId = '';

  let partRuns = 0;
  let partBalls = 0;
  let partBatterA = options.defaultStriker || '';
  let partBatterB = options.defaultNonStriker || '';

  const getBatter = (name: string, id = ''): BatterLine => {
    const key = name || 'Batter';
    let b = batterMap.get(key);
    if (!b) {
      b = {
        id: id || key.toLowerCase().replace(/\s+/g, '-'),
        name: key,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        isRetiredHurt: false,
        dismissalText: 'not out',
      };
      batterMap.set(key, b);
    }
    return b;
  };

  const getBowler = (name: string, id = ''): BowlerLine => {
    const key = name || 'Bowler';
    let bw = bowlerMap.get(key);
    if (!bw) {
      bw = {
        id: id || key.toLowerCase().replace(/\s+/g, '-'),
        name: key,
        balls: 0,
        overs: '0.0',
        maidens: 0,
        runs: 0,
        wickets: 0,
        economy: 0,
        average: null,
        bowlingStrikeRate: null,
        wides: 0,
        noBalls: 0,
        dots: 0,
      };
      bowlerMap.set(key, bw);
    }
    return bw;
  };

  for (const ev of activeEvents) {
    if (ev.isSuperOver) isSuperOver = true;
    const striker = getBatter(ev.strikerName, ev.strikerId);
    if (ev.nonStrikerName) getBatter(ev.nonStrikerName, ev.nonStrikerId);
    const bowler = getBowler(ev.bowlerName, ev.bowlerId);

    currentStrikerName = ev.strikerName;
    currentStrikerId = ev.strikerId || striker.id;
    if (ev.nonStrikerName) {
      currentNonStrikerName = ev.nonStrikerName;
      currentNonStrikerId = ev.nonStrikerId || '';
    }
    currentBowlerName = ev.bowlerName;
    currentBowlerId = ev.bowlerId || bowler.id;

    if (!partBatterA) partBatterA = currentStrikerName;
    if (!partBatterB) partBatterB = currentNonStrikerName || 'Partner';

    const overIndex = Math.floor(legalBalls / bpo);
    if (!overMap.has(overIndex)) {
      overMap.set(overIndex, {
        overNumber: overIndex + 1,
        bowlerName: ev.bowlerName,
        runs: 0,
        bowlerRuns: 0,
        wickets: 0,
        isMaiden: false,
        balls: [],
      });
    }
    const overRec = overMap.get(overIndex)!;

    const batRuns = ev.runsBat || 0;
    const extRuns = ev.extraRuns || 0;
    const penRuns = ev.penaltyRuns || 0;
    const ballTotal = batRuns + extRuns + penRuns;

    runs += ballTotal;
    partRuns += ballTotal;
    overRec.runs += ballTotal;

    if (ev.extraType === 'wide') {
      // Cric-Arena rule: Wide is charged to bowler, never counts as batter ball faced, never clears Free Hit
      wides += extRuns;
      bowler.wides += extRuns;
      bowler.runs += extRuns;
      overRec.bowlerRuns += extRuns;
    } else if (ev.extraType === 'noball') {
      // Cric-Arena rule: No-ball + bat runs charged to bowler, batter faces the ball, triggers Free Hit carryover
      noBalls += extRuns;
      bowler.noBalls += 1;
      bowler.runs += batRuns + extRuns;
      overRec.bowlerRuns += batRuns + extRuns;
      striker.runs += batRuns;
      striker.balls += 1;
      if (batRuns === 4) {
        striker.fours += 1;
        boundaryRuns += 4;
      }
      if (batRuns === 6) {
        striker.sixes += 1;
        boundaryRuns += 6;
      }
      isNextBallFreeHit = true;
    } else if (ev.extraType === 'bye') {
      // Cric-Arena rule: Byes do NOT charge bowler and do NOT break a maiden over
      byes += extRuns;
      striker.balls += 1;
      if (extRuns === 0 && batRuns === 0) bowler.dots += 1;
    } else if (ev.extraType === 'legbye') {
      // Cric-Arena rule: Leg-byes do NOT charge bowler and do NOT break a maiden over
      legByes += extRuns;
      striker.balls += 1;
      if (extRuns === 0 && batRuns === 0) bowler.dots += 1;
    } else if (ev.extraType === 'penalty') {
      // Cric-Arena rule: Penalty runs do NOT charge bowler and do NOT break a maiden over
      penalties += penRuns || extRuns;
    } else {
      striker.runs += batRuns;
      striker.balls += 1;
      bowler.runs += batRuns;
      overRec.bowlerRuns += batRuns;
      if (batRuns === 4) {
        striker.fours += 1;
        boundaryRuns += 4;
      }
      if (batRuns === 6) {
        striker.sixes += 1;
        boundaryRuns += 6;
      }
      if (batRuns === 0 && !ev.wicketType) bowler.dots += 1;
    }

    if (ev.isLegal) {
      legalBalls += 1;
      partBalls += 1;
      bowler.balls += 1;
      if (ballTotal === 0) legalDotBalls += 1;
      // Only a legal non-no-ball delivery consumes an active Free Hit
      if (ev.extraType !== 'noball') {
        isNextBallFreeHit = false;
      }
    }

    const isWicketCounted = Boolean(ev.wicketType && ev.wicketType !== 'Retired Hurt');
    if (isWicketCounted) {
      wickets += 1;
      overRec.wickets += 1;
      const outName = ev.dismissedPlayerName || ev.strikerName;
      const outBat = getBatter(outName, ev.dismissedPlayerId);
      outBat.isOut = true;
      outBat.isRetiredHurt = false;
      const desc = ev.fielderName
        ? `${ev.wicketType} (${ev.fielderName}) b ${ev.bowlerName}`
        : ev.wicketType === 'Run Out'
        ? `run out (${ev.fielderName || 'direct'})`
        : ev.wicketType === 'Bowled'
        ? `b ${ev.bowlerName}`
        : ev.wicketType === 'Retired Out'
        ? 'retired out'
        : `${ev.wicketType} b ${ev.bowlerName}`;
      outBat.dismissalText = desc;

      if (isDismissalCreditedToBowler(ev.wicketType)) {
        bowler.wickets += 1;
      }

      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        overLabel: formatOvers(legalBalls, bpo),
        batterName: outName,
        dismissal: desc,
      });

      partnerships.push({
        wicketNumber: wickets,
        batterA: partBatterA,
        batterB: partBatterB,
        runs: partRuns,
        balls: partBalls,
      });

      partRuns = 0;
      partBalls = 0;

      if (ev.nextBatterName) {
        getBatter(ev.nextBatterName, ev.nextBatterId);
        if (outName === currentStrikerName) {
          currentStrikerName = ev.nextBatterName;
          currentStrikerId = ev.nextBatterId || '';
        } else {
          currentNonStrikerName = ev.nextBatterName;
          currentNonStrikerId = ev.nextBatterId || '';
        }
        partBatterA = currentStrikerName;
        partBatterB = currentNonStrikerName;
      }
    } else if (ev.wicketType === 'Retired Hurt') {
      const outBat = getBatter(ev.dismissedPlayerName || ev.strikerName);
      outBat.isRetiredHurt = true;
      outBat.isOut = false;
      outBat.dismissalText = 'retired hurt';
      if (ev.nextBatterName) {
        getBatter(ev.nextBatterName, ev.nextBatterId);
        currentStrikerName = ev.nextBatterName;
        currentStrikerId = ev.nextBatterId || '';
      }
    }

    const runsForSwap =
      ev.extraType === 'bye' || ev.extraType === 'legbye'
        ? extRuns
        : ev.extraType === 'wide'
        ? Math.max(0, extRuns - 1)
        : batRuns;

    if (runsForSwap % 2 === 1 && currentNonStrikerName) {
      const tmpN = currentStrikerName;
      const tmpId = currentStrikerId;
      currentStrikerName = currentNonStrikerName;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerName = tmpN;
      currentNonStrikerId = tmpId;
    }

    if (ev.isLegal && legalBalls % bpo === 0 && currentNonStrikerName) {
      const tmpN = currentStrikerName;
      const tmpId = currentStrikerId;
      currentStrikerName = currentNonStrikerName;
      currentStrikerId = currentNonStrikerId;
      currentNonStrikerName = tmpN;
      currentNonStrikerId = tmpId;
    }

    overRec.balls.push({
      label: formatBallBadge(ev),
      runs: ballTotal,
      isWicket: isWicketCounted,
      isBoundary: batRuns === 4 || batRuns === 6,
      isExtra: ev.extraType !== 'none' && ev.extraType !== 'penalty',
      isLegal: ev.isLegal,
    });

    if (typeof ev.shotAngle === 'number' && typeof ev.shotDistance === 'number') {
      shots.push({
        angle: ev.shotAngle,
        distance: ev.shotDistance,
        runs: batRuns,
        batter: ev.strikerName,
        isWicket: isWicketCounted,
      });
    } else if (batRuns > 0 || isWicketCounted) {
      const deterministicAngle = (ev.sequence * 67 + batRuns * 43) % 360;
      const deterministicDist = batRuns === 6 ? 96 : batRuns === 4 ? 86 : batRuns === 3 ? 68 : batRuns === 2 ? 52 : 34;
      shots.push({
        angle: deterministicAngle,
        distance: deterministicDist,
        runs: batRuns,
        batter: ev.strikerName,
        isWicket: isWicketCounted,
      });
    }

    if (typeof ev.pitchX === 'number' && typeof ev.pitchY === 'number') {
      pitchPoints.push({
        x: ev.pitchX,
        y: ev.pitchY,
        runs: ballTotal,
        isWicket: isWicketCounted,
        bowler: ev.bowlerName,
        label: formatBallBadge(ev),
      });
    } else if (ev.isLegal) {
      const px = 22 + ((ev.sequence * 37) % 56);
      const py = 18 + ((ev.sequence * 53) % 64);
      pitchPoints.push({
        x: px,
        y: py,
        runs: ballTotal,
        isWicket: isWicketCounted,
        bowler: ev.bowlerName,
        label: formatBallBadge(ev),
      });
    }
  }

  if (partBalls > 0 || partRuns > 0) {
    partnerships.push({
      wicketNumber: wickets + 1,
      batterA: partBatterA || currentStrikerName || 'Batter 1',
      batterB: partBatterB || currentNonStrikerName || 'Batter 2',
      runs: partRuns,
      balls: partBalls,
    });
  }

  const batters = Array.from(batterMap.values()).map((b) => ({
    ...b,
    strikeRate: b.balls > 0 ? Number(((b.runs / b.balls) * 100).toFixed(1)) : 0,
    isOnStrike: !b.isOut && !b.isRetiredHurt && b.name === currentStrikerName,
  }));

  const bowlers = Array.from(bowlerMap.values()).map((bw) => ({
    ...bw,
    overs: formatOvers(bw.balls, bpo),
    economy: bw.balls > 0 ? Number((bw.runs / (bw.balls / bpo)).toFixed(2)) : 0,
    average: bw.wickets > 0 ? Number((bw.runs / bw.wickets).toFixed(2)) : null,
    bowlingStrikeRate: bw.wickets > 0 ? Number((bw.balls / bw.wickets).toFixed(1)) : null,
  }));

  // Strict Cric-Arena maiden rule: complete legal over AND zero bowler-charged runs (byes/leg-byes/penalties do NOT break maiden)
  const overs: OverSummary[] = Array.from(overMap.values())
    .sort((a, b) => a.overNumber - b.overNumber)
    .map((ov) => {
      const legalCount = ov.balls.filter((bl) => bl.isLegal).length;
      const isMaiden = legalCount >= bpo && ov.bowlerRuns === 0;
      if (isMaiden) {
        const bw = bowlers.find((x) => x.name === ov.bowlerName);
        if (bw) bw.maidens += 1;
      }
      return { ...ov, isMaiden };
    });

  // Compute phase splits (Powerplay / Middle / Death)
  const deathStartOver =
    oversLimit <= 6 ? Math.max(ppOvers + 1, oversLimit) : oversLimit <= 10 ? 8 : oversLimit <= 20 ? 16 : Math.max(ppOvers + 1, oversLimit - 10);

  const buckets = [
    { label: 'Powerplay', start: 1, end: Math.max(1, ppOvers) },
    { label: 'Middle', start: ppOvers + 1, end: Math.max(ppOvers, deathStartOver - 1) },
    { label: 'Death', start: deathStartOver, end: oversLimit },
  ].filter((bk) => bk.start <= bk.end && bk.start <= oversLimit);

  const phaseSplits: PhaseSplit[] = buckets.map((bk) => {
    const phaseOvers = overs.filter((o) => o.overNumber >= bk.start && o.overNumber <= bk.end);
    let pRuns = 0;
    let pWickets = 0;
    let pLegal = 0;
    let pBoundaries = 0;
    let pDots = 0;
    for (const o of phaseOvers) {
      pRuns += o.runs;
      pWickets += o.wickets;
      for (const bl of o.balls) {
        if (bl.isLegal) {
          pLegal += 1;
          if (bl.runs === 0) pDots += 1;
        }
        if (bl.isBoundary) pBoundaries += 1;
      }
    }
    return {
      label: bk.label,
      oversRange: bk.start === bk.end ? `Ov ${bk.start}` : `Ov ${bk.start}–${bk.end}`,
      runs: pRuns,
      wickets: pWickets,
      legalBalls: pLegal,
      oversFormatted: formatOvers(pLegal, bpo),
      runRate: pLegal > 0 ? Number((pRuns / (pLegal / bpo)).toFixed(2)) : 0,
      boundaries: pBoundaries,
      dots: pDots,
    };
  });

  let cumRuns = 0;
  let cumWickets = 0;
  const wormPoints: ComputedInnings['wormPoints'] = [{ over: 0, runs: 0, wickets: 0 }];
  const manhattanBars: ComputedInnings['manhattanBars'] = [];
  for (const ov of overs) {
    cumRuns += ov.runs;
    cumWickets += ov.wickets;
    wormPoints.push({ over: ov.overNumber, runs: cumRuns, wickets: cumWickets });
    manhattanBars.push({
      over: String(ov.overNumber),
      runs: ov.runs,
      wickets: ov.wickets,
      runRate: Number((cumRuns / ov.overNumber).toFixed(2)),
    });
  }

  const runRate = legalBalls > 0 ? Number((runs / (legalBalls / bpo)).toFixed(2)) : 0;
  const projectedScore = legalBalls > 0 ? Math.round(runRate * oversLimit) : 0;
  const boundaryPct = runs > 0 ? Number(((boundaryRuns / runs) * 100).toFixed(1)) : 0;
  const dotPct = legalBalls > 0 ? Number(((legalDotBalls / legalBalls) * 100).toFixed(1)) : 0;

  const lastSixBalls = activeEvents.slice(-6).map((ev) => ({
    label: formatBallBadge(ev),
    isWicket: Boolean(ev.wicketType && ev.wicketType !== 'Retired Hurt'),
    isFour: ev.runsBat === 4,
    isSix: ev.runsBat === 6,
    isExtra: ev.extraType !== 'none' && ev.extraType !== 'penalty',
    isDot: ev.isLegal && ev.runsBat === 0 && ev.extraRuns === 0 && !ev.penaltyRuns && !ev.wicketType,
  }));

  return {
    innings: inningsNumber,
    runs,
    wickets,
    legalBalls,
    oversFormatted: formatOvers(legalBalls, bpo),
    extras: {
      total: wides + noBalls + byes + legByes + penalties,
      wides,
      noBalls,
      byes,
      legByes,
      penalties,
    },
    runRate,
    projectedScore,
    boundaryPct,
    dotPct,
    phaseSplits,
    batters,
    bowlers,
    fallOfWickets,
    partnerships,
    overs,
    lastSixBalls,
    currentStrikerName,
    currentStrikerId,
    currentNonStrikerName,
    currentNonStrikerId,
    currentBowlerName,
    currentBowlerId,
    isNextBallFreeHit,
    isSuperOver,
    wormPoints,
    manhattanBars,
    shots,
    pitchPoints,
    activeEvents,
  };
}

export function estimateWinProbability(params: {
  innings: 1 | 2;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversLimit: number;
  ballsPerOver?: number;
  target?: number;
}): { battingWinPct: number; bowlingWinPct: number; label: string } {
  const bpo = params.ballsPerOver || 6;
  const totalBalls = Math.max(1, params.oversLimit * bpo);
  const ballsRemaining = Math.max(0, totalBalls - params.legalBalls);
  const wicketsInHand = Math.max(0, 10 - params.wickets);

  if (params.innings === 2 && params.target) {
    const needed = params.target - params.runs;
    if (needed <= 0) return { battingWinPct: 100, bowlingWinPct: 0, label: 'Target achieved' };
    if (wicketsInHand === 0 || ballsRemaining === 0) {
      return { battingWinPct: 0, bowlingWinPct: 100, label: 'Chase ended' };
    }
    const rrr = needed / (ballsRemaining / bpo);
    const par = params.target / params.oversLimit;
    const pressure = (par - rrr) * 0.48 + (wicketsInHand - 5) * 0.34 - (needed / Math.max(1, ballsRemaining)) * 0.9 + 0.65;
    const prob = 1 / (1 + Math.exp(-pressure));
    const batPct = Math.round(Math.max(2, Math.min(98, prob * 100)));
    return {
      battingWinPct: batPct,
      bowlingWinPct: 100 - batPct,
      label: rrr <= par ? 'Chase ahead of required rate' : 'Bowling side holding pressure',
    };
  }

  const crr = params.legalBalls > 0 ? params.runs / (params.legalBalls / bpo) : 7.5;
  const baselinePar = params.oversLimit <= 10 ? 10 : params.oversLimit <= 20 ? 8.2 : 5.8;
  const score = (crr - baselinePar) * 0.35 + (wicketsInHand - 7) * 0.25;
  const batPct = Math.round(Math.max(15, Math.min(85, (1 / (1 + Math.exp(-score))) * 100)));
  return {
    battingWinPct: batPct,
    bowlingWinPct: 100 - batPct,
    label: 'First innings pacing estimate',
  };
}

/**
 * Strict Cric-Arena Tournament Standings & 5-Step Tie-Breaker Hierarchy:
 * 1) Points (Win = 2, Tie/No-Result = 1, Loss = 0)
 * 2) Most Wins
 * 3) Head-to-Head Wins among tied teams
 * 4) Net Run Rate (NRR) — all-out uses full allotted/DLS quota; Super Overs & No-Result excluded
 * 5) Overall Bowling Strike Rate (lower is better)
 */
export function computePointsTable(teams: TeamDoc[], matches: MatchDoc[]): PointsRow[] {
  const map = new Map<string, PointsRow>();
  for (const t of teams) {
    map.set(t.id, {
      teamId: t.id,
      teamName: t.name,
      shortCode: t.shortCode,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      nr: 0,
      points: 0,
      runsFor: 0,
      oversFor: 0,
      runsAgainst: 0,
      oversAgainst: 0,
      nrr: 0,
      headToHeadWins: 0,
      wicketsTaken: 0,
      ballsBowled: 0,
      bowlingStrikeRate: null,
      tieBreakReason: '',
      form: [],
    });
  }

  const completedResults: Array<{ teamAId: string; teamBId: string; winnerTeamId?: string }> = [];

  for (const m of matches) {
    if (m.status !== 'completed' && m.status !== 'abandoned') continue;
    const rowA = map.get(m.teamAId);
    const rowB = map.get(m.teamBId);
    if (!rowA || !rowB) continue;

    rowA.played += 1;
    rowB.played += 1;

    // Abandoned / No-Result: 1 pt each, excluded strictly from NRR & Bowling SR
    if (m.status === 'abandoned') {
      rowA.nr += 1;
      rowB.nr += 1;
      rowA.points += 1;
      rowB.points += 1;
      rowA.form.push('N');
      rowB.form.push('N');
      continue;
    }

    completedResults.push({ teamAId: m.teamAId, teamBId: m.teamBId, winnerTeamId: m.winnerTeamId });

    if (!m.winnerTeamId) {
      rowA.tied += 1;
      rowB.tied += 1;
      rowA.points += 1;
      rowB.points += 1;
      rowA.form.push('T');
      rowB.form.push('T');
    } else if (m.winnerTeamId === m.teamAId) {
      rowA.won += 1;
      rowA.points += 2;
      rowA.form.push('W');
      rowB.lost += 1;
      rowB.form.push('L');
    } else if (m.winnerTeamId === m.teamBId) {
      rowB.won += 1;
      rowB.points += 2;
      rowB.form.push('W');
      rowA.lost += 1;
      rowA.form.push('L');
    }

    const s = m.summary;
    const bpo = m.ballsPerOver || 6;
    if (s && s.innings1TeamId && s.innings2TeamId) {
      const i1Row = map.get(s.innings1TeamId);
      const i2Row = map.get(s.innings2TeamId);
      const i1Quota = s.innings1OversQuota || m.oversLimit;
      const i2Quota = s.innings2OversQuota || m.revisedTarget?.overs || m.oversLimit;
      const i1AllOut = Boolean(s.innings1AllOut || (s.innings1Wickets || 0) >= 10);
      const i2AllOut = Boolean(s.innings2AllOut || (s.innings2Wickets || 0) >= 10);

      // Cric-Arena NRR: all-out team uses FULL allotted (or DLS-revised) overs quota
      const i1Overs = i1AllOut ? i1Quota : (s.innings1Balls || 0) / bpo;
      const i2Overs = i2AllOut ? i2Quota : (s.innings2Balls || 0) / bpo;

      // DLS note: if match revised target applied to innings 2, Cric-Arena sets innings 1 effective runs to (target - 1) over revised overs
      const effectiveI1Runs =
        s.isDlsRevised && m.revisedTarget?.targetRuns ? m.revisedTarget.targetRuns - 1 : s.innings1Runs || 0;
      const effectiveI1Overs =
        s.isDlsRevised && m.revisedTarget?.overs ? m.revisedTarget.overs : i1Overs;

      if (i1Row && i2Row && effectiveI1Overs > 0 && i2Overs > 0) {
        i1Row.runsFor += effectiveI1Runs;
        i1Row.oversFor += effectiveI1Overs;
        i1Row.runsAgainst += s.innings2Runs || 0;
        i1Row.oversAgainst += i2Overs;
        i1Row.wicketsTaken += s.innings2Wickets || 0;
        i1Row.ballsBowled += s.innings2Balls || 0;

        i2Row.runsFor += s.innings2Runs || 0;
        i2Row.oversFor += i2Overs;
        i2Row.runsAgainst += effectiveI1Runs;
        i2Row.oversAgainst += effectiveI1Overs;
        i2Row.wicketsTaken += s.innings1Wickets || 0;
        i2Row.ballsBowled += s.innings1Balls || 0;
      }
    }
  }

  const rows: PointsRow[] = Array.from(map.values()).map((r) => {
    const forRate = r.oversFor > 0 ? r.runsFor / r.oversFor : 0;
    const againstRate = r.oversAgainst > 0 ? r.runsAgainst / r.oversAgainst : 0;
    return {
      ...r,
      nrr: Number((forRate - againstRate).toFixed(3)),
      bowlingStrikeRate: r.wicketsTaken > 0 ? Number((r.ballsBowled / r.wicketsTaken).toFixed(2)) : null,
      form: r.form.slice(-5),
    };
  });

  // Compute Head-to-Head wins among teams tied on (points, won)
  const groupKey = (r: PointsRow) => `${r.points}:${r.won}`;
  const groups = new Map<string, PointsRow[]>();
  for (const r of rows) {
    const k = groupKey(r);
    const list = groups.get(k) || [];
    list.push(r);
    groups.set(k, list);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const tiedIds = new Set(group.map((x) => x.teamId));
    for (const r of group) {
      r.headToHeadWins = completedResults.filter(
        (m) =>
          m.winnerTeamId === r.teamId &&
          tiedIds.has(m.teamAId) &&
          tiedIds.has(m.teamBId)
      ).length;
    }
  }

  const sorted = rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    if (b.headToHeadWins !== a.headToHeadWins) return b.headToHeadWins - a.headToHeadWins;
    if (b.nrr !== a.nrr) return b.nrr - a.nrr;
    const aSr = a.bowlingStrikeRate ?? Number.POSITIVE_INFINITY;
    const bSr = b.bowlingStrikeRate ?? Number.POSITIVE_INFINITY;
    if (aSr !== bSr) return aSr - bSr;
    return a.teamName.localeCompare(b.teamName);
  });

  // Annotate tie-break reason when adjacent row shares the same points
  return sorted.map((r, i) => {
    const peer = sorted.find((o, oi) => oi !== i && o.points === r.points && o.played > 0);
    if (!peer || r.played === 0) return r;
    if (r.won !== peer.won) return { ...r, tieBreakReason: 'Most Wins' };
    if (r.headToHeadWins !== peer.headToHeadWins) return { ...r, tieBreakReason: 'H2H' };
    if (r.nrr !== peer.nrr) return { ...r, tieBreakReason: 'NRR' };
    if ((r.bowlingStrikeRate ?? 9999) !== (peer.bowlingStrikeRate ?? 9999)) return { ...r, tieBreakReason: 'Bowl SR' };
    return r;
  });
}

export interface PlayerIccMetrics {
  player: PlayerDoc;
  inningsBatted: number;
  notOuts: number;
  dismissals: number;
  battingAvg: number | null;
  strikeRate: number;
  oversBowledFormatted: string;
  oversBowledDecimal: number;
  bowlingAvg: number | null;
  economy: number | null;
  bowlingStrikeRate: number | null;
  bestBowlingWickets: number;
  bestBowlingRuns: number;
  bestBowlingLabel: string;
  mvpScore: number;
}

export function computePlayerIccMetrics(p: PlayerDoc): PlayerIccMetrics {
  const runs = p.runs || 0;
  const bf = p.ballsFaced || 0;
  const matches = p.matches || 0;
  const inningsBatted = p.inningsBatted ?? matches;
  const notOuts = Math.min(inningsBatted, p.notOuts || 0);
  const dismissals = Math.max(0, inningsBatted - notOuts);
  const battingAvg = dismissals > 0 ? Number((runs / dismissals).toFixed(2)) : null;
  const strikeRate = bf > 0 ? Number(((runs / bf) * 100).toFixed(1)) : 0;

  const ballsBowled = p.ballsBowled || 0;
  const runsConceded = p.runsConceded || 0;
  const wickets = p.wickets || 0;
  const oversBowledDecimal = ballsBowled / 6;
  const bowlingAvg = wickets > 0 ? Number((runsConceded / wickets).toFixed(2)) : null;
  const economy = ballsBowled > 0 ? Number((runsConceded / oversBowledDecimal).toFixed(2)) : null;
  const bowlingStrikeRate = wickets > 0 ? Number((ballsBowled / wickets).toFixed(1)) : null;

  const bbW = p.bestBowlingWickets ?? (wickets > 0 ? Math.min(wickets, 3) : 0);
  const bbR = p.bestBowlingRuns ?? (bbW > 0 ? Math.min(runsConceded, Math.round(runsConceded / Math.max(1, Math.ceil(wickets / Math.max(1, bbW))))) : 0);
  const bestBowlingLabel = bbW > 0 ? `${bbW}/${bbR}` : '—';

  const mvpScore = Number(
    (
      runs * 1 +
      (p.fours || 0) * 1 +
      (p.sixes || 0) * 2 +
      wickets * 25 +
      (p.catches || 0) * 10 +
      (p.fifties || 0) * 8 +
      (p.hundreds || 0) * 16
    ).toFixed(1)
  );

  return {
    player: p,
    inningsBatted,
    notOuts,
    dismissals,
    battingAvg,
    strikeRate,
    oversBowledFormatted: formatOvers(ballsBowled, 6),
    oversBowledDecimal,
    bowlingAvg,
    economy,
    bowlingStrikeRate,
    bestBowlingWickets: bbW,
    bestBowlingRuns: bbR,
    bestBowlingLabel,
    mvpScore,
  };
}

export function rankBatters(
  players: PlayerDoc[],
  mode: 'runs' | 'average' | 'strikeRate' | 'sixes',
  qualifiedOnly = true
): PlayerIccMetrics[] {
  const list = players.map(computePlayerIccMetrics).filter((m) => {
    if (mode === 'runs') return (m.player.runs || 0) > 0;
    if (mode === 'sixes') return (m.player.sixes || 0) > 0;
    if (mode === 'average') return qualifiedOnly ? m.inningsBatted >= 3 && (m.player.runs || 0) >= 50 : m.inningsBatted >= 1;
    return qualifiedOnly ? (m.player.ballsFaced || 0) >= 30 : (m.player.ballsFaced || 0) > 0;
  });

  return list.sort((a, b) => {
    const aRuns = a.player.runs || 0;
    const bRuns = b.player.runs || 0;
    const aAvg = a.battingAvg ?? (aRuns > 0 ? Number.POSITIVE_INFINITY : -1);
    const bAvg = b.battingAvg ?? (bRuns > 0 ? Number.POSITIVE_INFINITY : -1);
    if (mode === 'runs') return bRuns - aRuns || bAvg - aAvg || b.strikeRate - a.strikeRate;
    if (mode === 'average') return bAvg - aAvg || bRuns - aRuns || b.strikeRate - a.strikeRate;
    if (mode === 'strikeRate') return b.strikeRate - a.strikeRate || bRuns - aRuns || bAvg - aAvg;
    return (b.player.sixes || 0) - (a.player.sixes || 0) || bRuns - aRuns || b.strikeRate - a.strikeRate;
  });
}

export function rankBowlers(
  players: PlayerDoc[],
  mode: 'wickets' | 'economy' | 'average' | 'best',
  qualifiedOnly = true
): PlayerIccMetrics[] {
  const list = players.map(computePlayerIccMetrics).filter((m) => {
    if (mode === 'wickets') return (m.player.wickets || 0) > 0;
    if (mode === 'best') return m.bestBowlingWickets > 0;
    if (mode === 'economy') return qualifiedOnly ? m.oversBowledDecimal >= 4 : (m.player.ballsBowled || 0) > 0;
    return qualifiedOnly ? (m.player.wickets || 0) >= 3 : (m.player.wickets || 0) > 0;
  });

  return list.sort((a, b) => {
    const aW = a.player.wickets || 0;
    const bW = b.player.wickets || 0;
    const aAvg = a.bowlingAvg ?? Number.POSITIVE_INFINITY;
    const bAvg = b.bowlingAvg ?? Number.POSITIVE_INFINITY;
    const aEcon = a.economy ?? Number.POSITIVE_INFINITY;
    const bEcon = b.economy ?? Number.POSITIVE_INFINITY;
    const aSr = a.bowlingStrikeRate ?? Number.POSITIVE_INFINITY;
    const bSr = b.bowlingStrikeRate ?? Number.POSITIVE_INFINITY;
    if (mode === 'wickets') return bW - aW || aAvg - bAvg || aEcon - bEcon || aSr - bSr;
    if (mode === 'economy') return aEcon - bEcon || bW - aW || aAvg - bAvg;
    if (mode === 'average') return aAvg - bAvg || bW - aW || aEcon - bEcon;
    return b.bestBowlingWickets - a.bestBowlingWickets || a.bestBowlingRuns - b.bestBowlingRuns || bW - aW;
  });
}

export function rankMvp(players: PlayerDoc[]): PlayerIccMetrics[] {
  return players.map(computePlayerIccMetrics).sort((a, b) => b.mvpScore - a.mvpScore);
}

export function generateFixtures(
  teamIds: string[],
  structure: 'Round-Robin' | 'Knockout' | 'League' | 'Custom'
): Array<{ teamAId: string; teamBId: string; roundLabel: string }> {
  const fixtures: Array<{ teamAId: string; teamBId: string; roundLabel: string }> = [];
  if (teamIds.length < 2) return fixtures;

  if (structure === 'Knockout') {
    const count = teamIds.length;
    const label = count <= 2 ? 'Final' : count <= 4 ? 'Semi-Final' : 'Quarter-Final';
    for (let i = 0; i < count - 1; i += 2) {
      fixtures.push({
        teamAId: teamIds[i],
        teamBId: teamIds[i + 1],
        roundLabel: `${label} ${Math.floor(i / 2) + 1}`,
      });
    }
    return fixtures;
  }

  let matchNo = 1;
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      fixtures.push({
        teamAId: teamIds[i],
        teamBId: teamIds[j],
        roundLabel: `Match ${matchNo++}`,
      });
    }
  }
  return fixtures;
}
