import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  aggregateDcplPlayerCareers,
  buildMatchCompletionPayload,
  DCPL_CAPTAIN_UPDATES,
  DCPL_CITY,
  DCPL_COMPLETED_MATCHES,
  DCPL_PLAYER_UPDATES,
  DCPL_SCORECARDS_META_DOC_ID,
} from './dcpl2026Scorecards';

import { DCPL_TEAM_LOGOS_BY_KEY, DCPL_TOURNAMENT_LOGO_URL } from '../components/TeamBadge';

export const DCPL_TOURNAMENT_ID = 'dcpl26-tour';
export const DCPL_META_DOC_ID = 'dcpl2026Imported';
export const DCPL_POSTER_URL = '/assets/aistudio/IMG-20261209-WA0002_8b55bba6.jpg';

interface DcplTeamSeed {
  id: string;
  key: string;
  name: string;
  shortCode: string;
  captain: string;
  primaryColor: string;
  secondaryColor: string;
  players: string[]; // 14 auctioned players (captain prepended as #1)
}

export const DCPL_TEAMS: DcplTeamSeed[] = [
  {
    id: 'dcpl26-team-kusha',
    key: 'kusha',
    name: 'KUSHA',
    shortCode: 'KUSHA',
    captain: 'Manjeet',
    primaryColor: '#1E3A8A',
    secondaryColor: '#38BDF8',
    players: [
      'BHAIBAHV',
      'PURUSHOTAM',
      'RAHUL S',
      'DEEPAK SH',
      'S B HEMANT',
      'AMIT S',
      'KAMLESH',
      'SUJEET R',
      'RAHUL KR',
      'SATEESH P',
      'ASHUTOSH H',
      'SHUBHAM KR',
      'RAJ KUMAR',
      'K V SAI KR',
    ],
  },
  {
    id: 'dcpl26-team-astra',
    key: 'astra',
    name: 'ASTRA',
    shortCode: 'ASTRA',
    captain: 'Manish Badwani',
    primaryColor: '#DC2626',
    secondaryColor: '#38BDF8',
    players: [
      'KAMLESH S',
      'SANTANU B',
      'AMRESH',
      'SADIK',
      'DEEPRAJ',
      'ARUNISH',
      'TRILOK S',
      'RAKESH G',
      'DIPANSHU',
      'AJAY KR',
      'BHUSHAN DD',
      'BRIJESH M',
      'ANIL KR',
      'ALAM A',
    ],
  },
  {
    id: 'dcpl26-team-akash',
    key: 'akash',
    name: 'AKASH',
    shortCode: 'AKASH',
    captain: 'Dileep',
    primaryColor: '#0F172A',
    secondaryColor: '#10B981',
    players: [
      'DIPU RAY',
      'SWAPNIL S',
      'PRASHANT BO',
      'SUMAN KR',
      'SRIKANTH Y',
      'ABHISHEK A',
      'SURJEET BH',
      'RANJAN',
      'JAI PRAKASH',
      'RP KUMAR',
      'MOHIT P',
      'SACHIN',
      'GOVIND G',
      'SELVA RAJ',
    ],
  },
  {
    id: 'dcpl26-team-vishnu',
    key: 'vishnu',
    name: 'VISHNU',
    shortCode: 'VISHNU',
    captain: 'M. Rakesh',
    primaryColor: '#2563EB',
    secondaryColor: '#60A5FA',
    players: [
      'VINOD TI',
      'RAVI TEJA',
      'VARDHANAM',
      'NAVEEN NA',
      'GANESH V',
      'B SUDHAKAR',
      'PANKAJ G',
      'PRASUN',
      'SANDEEP',
      'VINAY KR',
      'SAURABH R',
      'SAMVIRT JI K',
      'GAURAB',
      'GANESH',
    ],
  },
  {
    id: 'dcpl26-team-star',
    key: 'star',
    name: 'STAR',
    shortCode: 'STAR',
    captain: 'Prashant',
    primaryColor: '#991B1B',
    secondaryColor: '#F59E0B',
    players: [
      'BRIJESH TI',
      'MUKESH KR M',
      'SAI BABA',
      'KRISHNA K',
      'SUDAM M',
      'ROSHAN P',
      'PANKAJ KR',
      'GUNJESH',
      'PAVAN P',
      'NANAK',
      'RAHUL ASL',
      'S KANAN',
      'TH NARESH',
      'SAMIT',
    ],
  },
  {
    id: 'dcpl26-team-rudram',
    key: 'rudram',
    name: 'RUDRAM',
    shortCode: 'RUDRAM',
    captain: 'G. Manoj',
    primaryColor: '#D97706',
    secondaryColor: '#0F172A',
    players: [
      'MRINAL M',
      'VITTAL D',
      'MIHIR D',
      'JANJIR D',
      'RAJNISH K',
      'MOHIT KR',
      'MAHESH K',
      'MANTOSH G',
      'KAMALIYA H',
      'B RAJU',
      'MD ISHRAFIL',
      'GAUTAM DAS',
      'VENKATESH',
      'ABHIJIT BH',
    ],
  },
];

interface DcplFixtureSeed {
  id: string;
  date: string;
  time: string;
  roundLabel: string;
  teamAKey?: string;
  teamBKey?: string;
  tbdA?: { id: string; name: string; short: string };
  tbdB?: { id: string; name: string; short: string };
  titleOverride?: string;
  umpireName: string;
  scorerNote: string;
}

const DAY_WORKS_SUFFIX = (waterTeam: string, slot: 1 | 2 | 3) => {
  if (slot === 1) return `Water: ${waterTeam} · Ground Pre & DLOMI Sound`;
  if (slot === 3) return `Water: ${waterTeam} · Ground Closing`;
  return `Water: ${waterTeam}`;
};

export const DCPL_FIXTURES: DcplFixtureSeed[] = [
  // Rescheduled from 12 Dec 2026 (Sat) → 25 Dec 2026 (Friday)
  {
    id: 'dcpl26-m01',
    date: '2026-12-25',
    time: '08:30',
    roundLabel: 'League · Postponed (25 Dec) · M1',
    teamAKey: 'astra',
    teamBKey: 'akash',
    umpireName: 'RUDRAM & STAR',
    scorerNote: DAY_WORKS_SUFFIX('STAR', 1),
  },
  {
    id: 'dcpl26-m02',
    date: '2026-12-25',
    time: '11:00',
    roundLabel: 'League · Postponed (25 Dec) · M2',
    teamAKey: 'kusha',
    teamBKey: 'vishnu',
    umpireName: 'ASTRA & AKASH',
    scorerNote: DAY_WORKS_SUFFIX('STAR', 2),
  },
  {
    id: 'dcpl26-m03',
    date: '2026-12-25',
    time: '14:00',
    roundLabel: 'League · Postponed (25 Dec) · M3',
    teamAKey: 'rudram',
    teamBKey: 'star',
    umpireName: 'KUSHA & VISHNU',
    scorerNote: DAY_WORKS_SUFFIX('STAR', 3),
  },
  // Day 2 — 13 Dec 2026 (Sunday)
  {
    id: 'dcpl26-m04',
    date: '2026-12-13',
    time: '08:30',
    roundLabel: 'League · Day 2 · M4',
    teamAKey: 'kusha',
    teamBKey: 'rudram',
    umpireName: 'ASTRA & STAR',
    scorerNote: DAY_WORKS_SUFFIX('AKASH', 1),
  },
  {
    id: 'dcpl26-m05',
    date: '2026-12-13',
    time: '11:00',
    roundLabel: 'League · Day 2 · M5',
    teamAKey: 'akash',
    teamBKey: 'vishnu',
    umpireName: 'KUSHA & RUDRAM',
    scorerNote: DAY_WORKS_SUFFIX('AKASH', 2),
  },
  {
    id: 'dcpl26-m06',
    date: '2026-12-13',
    time: '14:00',
    roundLabel: 'League · Day 2 · M6',
    teamAKey: 'astra',
    teamBKey: 'star',
    umpireName: 'AKASH & VISHNU',
    scorerNote: DAY_WORKS_SUFFIX('AKASH', 3),
  },
  // Day 3 — 19 Dec 2026 (Saturday)
  {
    id: 'dcpl26-m07',
    date: '2026-12-19',
    time: '08:30',
    roundLabel: 'League · Day 3 · M7',
    teamAKey: 'astra',
    teamBKey: 'kusha',
    umpireName: 'RUDRAM & VISHNU',
    scorerNote: DAY_WORKS_SUFFIX('VISHNU', 1),
  },
  {
    id: 'dcpl26-m08',
    date: '2026-12-19',
    time: '11:00',
    roundLabel: 'League · Day 3 · M8',
    teamAKey: 'akash',
    teamBKey: 'star',
    umpireName: 'ASTRA & KUSHA',
    scorerNote: DAY_WORKS_SUFFIX('VISHNU', 2),
  },
  {
    id: 'dcpl26-m09',
    date: '2026-12-19',
    time: '14:00',
    roundLabel: 'League · Day 3 · M9',
    teamAKey: 'rudram',
    teamBKey: 'vishnu',
    umpireName: 'AKASH & STAR',
    scorerNote: DAY_WORKS_SUFFIX('VISHNU', 3),
  },
  // Day 4 — 20 Dec 2026 (Sunday)
  {
    id: 'dcpl26-m10',
    date: '2026-12-20',
    time: '08:30',
    roundLabel: 'League · Day 4 · M10',
    teamAKey: 'akash',
    teamBKey: 'rudram',
    umpireName: 'ASTRA & VISHNU',
    scorerNote: DAY_WORKS_SUFFIX('KUSHA', 1),
  },
  {
    id: 'dcpl26-m11',
    date: '2026-12-20',
    time: '11:00',
    roundLabel: 'League · Day 4 · M11',
    teamAKey: 'kusha',
    teamBKey: 'star',
    umpireName: 'AKASH & RUDRAM',
    scorerNote: DAY_WORKS_SUFFIX('KUSHA', 2),
  },
  {
    id: 'dcpl26-m12',
    date: '2026-12-20',
    time: '14:00',
    roundLabel: 'League · Day 4 · M12',
    teamAKey: 'astra',
    teamBKey: 'vishnu',
    umpireName: 'KUSHA & STAR',
    scorerNote: DAY_WORKS_SUFFIX('KUSHA', 3),
  },
  // Day 5 — 26 Dec 2026 (Saturday)
  {
    id: 'dcpl26-m13',
    date: '2026-12-26',
    time: '08:30',
    roundLabel: 'League · Day 5 · M13',
    teamAKey: 'star',
    teamBKey: 'vishnu',
    umpireName: 'AKASH & KUSHA',
    scorerNote: DAY_WORKS_SUFFIX('RUDRAM', 1),
  },
  {
    id: 'dcpl26-m14',
    date: '2026-12-26',
    time: '11:00',
    roundLabel: 'League · Day 5 · M14',
    teamAKey: 'astra',
    teamBKey: 'rudram',
    umpireName: 'STAR & VISHNU',
    scorerNote: DAY_WORKS_SUFFIX('RUDRAM', 2),
  },
  {
    id: 'dcpl26-m15',
    date: '2026-12-26',
    time: '14:00',
    roundLabel: 'League · Day 5 · M15',
    teamAKey: 'akash',
    teamBKey: 'kusha',
    umpireName: 'ASTRA & RUDRAM',
    scorerNote: DAY_WORKS_SUFFIX('RUDRAM', 3),
  },
  // Playoffs
  {
    id: 'dcpl26-m16',
    date: '2026-12-27',
    time: '09:00',
    roundLabel: 'Qualifier 1',
    titleOverride: 'QUALIFIER 1 · 1st Seed vs 2nd Seed',
    tbdA: { id: 'TBD-Q1-A', name: '1st Ranked (TBD)', short: 'Q1-A' },
    tbdB: { id: 'TBD-Q1-B', name: '2nd Ranked (TBD)', short: 'Q1-B' },
    umpireName: 'Committee',
    scorerNote: 'DCPL Committee',
  },
  {
    id: 'dcpl26-m17',
    date: '2026-12-27',
    time: '14:00',
    roundLabel: 'Eliminator',
    titleOverride: 'ELIMINATOR · 3rd Seed vs 4th Seed',
    tbdA: { id: 'TBD-EL-A', name: '3rd Ranked (TBD)', short: 'EL-A' },
    tbdB: { id: 'TBD-EL-B', name: '4th Ranked (TBD)', short: 'EL-B' },
    umpireName: 'Committee',
    scorerNote: 'DCPL Committee',
  },
  {
    id: 'dcpl26-m18',
    date: '2027-01-02',
    time: '09:00',
    roundLabel: 'Qualifier 2',
    titleOverride: 'QUALIFIER 2 · Q1 Loser vs EL Winner',
    tbdA: { id: 'TBD-Q2-A', name: 'Q1 Loser (TBD)', short: 'Q2-A' },
    tbdB: { id: 'TBD-Q2-B', name: 'EL Winner (TBD)', short: 'Q2-B' },
    umpireName: 'Committee',
    scorerNote: 'DCPL Committee',
  },
  {
    id: 'dcpl26-m19',
    date: '2027-01-03',
    time: '12:00',
    roundLabel: 'Final',
    titleOverride: 'DCPL-2026 FINAL · Q1 Winner vs Q2 Winner',
    tbdA: { id: 'TBD-FIN-A', name: 'Q1 Winner (TBD)', short: 'FIN-A' },
    tbdB: { id: 'TBD-FIN-B', name: 'Q2 Winner (TBD)', short: 'FIN-B' },
    umpireName: 'Committee',
    scorerNote: 'DCPL Committee',
  },
];

export async function importDcpl2026Tournament(): Promise<{ imported: boolean; message: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { imported: false, message: 'Please sign in with Google first to import DCPL-2026 Season-4.' };
  }
  if (!user.emailVerified) {
    return { imported: false, message: 'A verified Google email is required to save tournament records.' };
  }

  try {
    const [metaSnap, tourSnap] = await Promise.all([
      getDoc(doc(db, 'meta', DCPL_META_DOC_ID)),
      getDoc(doc(db, 'tournaments', DCPL_TOURNAMENT_ID)),
    ]);

    if (tourSnap.exists() || metaSnap.exists()) {
      return {
        imported: false,
        message: 'DCPL-2026 Season-4 is already loaded in Cric-Arena.',
      };
    }

    const batch = writeBatch(db);
    const uid = user.uid;

    // 1. Tournament document
    batch.set(doc(db, 'tournaments', DCPL_TOURNAMENT_ID), {
      name: 'DRDL Cricket Premier League (DCPL-2026) Season-4',
      format: 'Custom',
      structure: 'League',
      status: 'live',
      city: DCPL_CITY,
      startDate: '2026-12-13',
      endDate: '2027-01-03',
      oversPerSide: 15,
      organizerId: uid,
      teamIds: DCPL_TEAMS.map((t) => t.id),
      venues: ['KV Ground'],
      umpires: [
        'Committee',
        'RUDRAM & STAR',
        'ASTRA & AKASH',
        'KUSHA & VISHNU',
        'ASTRA & STAR',
        'KUSHA & RUDRAM',
        'AKASH & VISHNU',
        'RUDRAM & VISHNU',
        'ASTRA & KUSHA',
        'AKASH & STAR',
        'ASTRA & VISHNU',
        'AKASH & RUDRAM',
        'KUSHA & STAR',
        'AKASH & KUSHA',
        'STAR & VISHNU',
        'ASTRA & RUDRAM',
      ],
      description:
        'All Icons at One Place · Play Together Build Friendship · 15-over league + playoffs at KV Ground (12 Dec fixtures postponed to 25 Dec). Ground Pre: 1st match teams · Sound S/s: DLOMI by 1st match · Closing: Last match teams. All Rights Reserved with DCPL Committee.',
      logoDataUrl: DCPL_TOURNAMENT_LOGO_URL,
      isSeeded: false,
      createdAt: serverTimestamp(),
    });

    // 2. Teams & 90 Players (captain + 14 auctioned players per team)
    const teamByKey = new Map<string, DcplTeamSeed>();
    const squadIdsByKey = new Map<string, string[]>();
    const squadNamesByKey = new Map<string, string[]>();

    const careerMap = aggregateDcplPlayerCareers();
    const playerProfileMap = new Map(DCPL_PLAYER_UPDATES.map((p) => [p.id, p]));
    const completedById = new Map(DCPL_COMPLETED_MATCHES.map((c) => [c.matchId, c]));

    for (const team of DCPL_TEAMS) {
      teamByKey.set(team.key, team);
      const updatedCaptain = DCPL_CAPTAIN_UPDATES[team.id] || team.captain;
      batch.set(doc(db, 'teams', team.id), {
        name: team.name,
        shortCode: team.shortCode,
        city: DCPL_CITY,
        primaryColor: team.primaryColor,
        secondaryColor: team.secondaryColor,
        logoDataUrl: DCPL_TEAM_LOGOS_BY_KEY[team.key] || '',
        captainName: updatedCaptain,
        ownerId: uid,
        isSeeded: false,
        createdAt: serverTimestamp(),
      });

      const fullRoster = [team.captain, ...team.players]; // 15 exact
      const playerIds: string[] = [];
      const playerNames: string[] = [];

      fullRoster.forEach((rawName, idx) => {
        const jerseyNo = idx + 1;
        const pid = `dcpl26-pl-${team.key}-${String(jerseyNo).padStart(2, '0')}`;
        const prof = playerProfileMap.get(pid);
        const career = careerMap.get(pid);
        const finalName = prof?.name || rawName;
        playerIds.push(pid);
        playerNames.push(finalName);

        batch.set(doc(db, 'players', pid), {
          name: finalName.slice(0, 64),
          teamId: team.id,
          teamName: team.name,
          jerseyNumber: jerseyNo,
          role: prof?.isKeeper ? 'Wicketkeeper' : 'All-Rounder',
          battingStyle: prof?.battingStyle || '',
          bowlingStyle: '',
          isCaptain: idx === 0,
          isKeeper: Boolean(prof?.isKeeper),
          ownerId: uid,
          isSeeded: false,
          matches: career?.matches || 0,
          inningsBatted: career?.inningsBatted || 0,
          notOuts: career?.notOuts || 0,
          runs: career?.runs || 0,
          ballsFaced: career?.ballsFaced || 0,
          fours: career?.fours || 0,
          sixes: career?.sixes || 0,
          fifties: career?.fifties || 0,
          hundreds: career?.hundreds || 0,
          highestScore: career?.highestScore || 0,
          wickets: career?.wickets || 0,
          runsConceded: career?.runsConceded || 0,
          ballsBowled: career?.ballsBowled || 0,
          bestBowlingWickets: career?.bestBowlingWickets || 0,
          bestBowlingRuns: career?.bestBowlingRuns || 0,
          catches: 0,
          createdAt: serverTimestamp(),
        });
      });

      squadIdsByKey.set(team.key, playerIds);
      squadNamesByKey.set(team.key, playerNames);
    }

    // 3. 19 Fixtures (15 League + 4 Playoffs, with m01 & m04–m12 completed from official PDFs)
    for (const fx of DCPL_FIXTURES) {
      const teamA = fx.teamAKey ? teamByKey.get(fx.teamAKey) : undefined;
      const teamB = fx.teamBKey ? teamByKey.get(fx.teamBKey) : undefined;

      const teamAId = teamA ? teamA.id : fx.tbdA!.id;
      const teamBId = teamB ? teamB.id : fx.tbdB!.id;
      const teamAName = teamA ? teamA.name : fx.tbdA!.name;
      const teamBName = teamB ? teamB.name : fx.tbdB!.name;
      const teamAShort = teamA ? teamA.shortCode : fx.tbdA!.short;
      const teamBShort = teamB ? teamB.shortCode : fx.tbdB!.short;

      const playingXIA = fx.teamAKey ? (squadIdsByKey.get(fx.teamAKey) || []).slice(0, 11) : [];
      const playingXIB = fx.teamBKey ? (squadIdsByKey.get(fx.teamBKey) || []).slice(0, 11) : [];

      const activePlayers = [
        ...(fx.teamAKey ? squadNamesByKey.get(fx.teamAKey) || [] : []),
        ...(fx.teamBKey ? squadNamesByKey.get(fx.teamBKey) || [] : []),
      ].slice(0, 30);

      const completedSeed = completedById.get(fx.id);
      const completedPayload = completedSeed ? buildMatchCompletionPayload(completedSeed) : null;

      batch.set(doc(db, 'matches', fx.id), {
        title: (fx.titleOverride || `${teamAName} vs ${teamBName}`).slice(0, 100),
        tournamentId: DCPL_TOURNAMENT_ID,
        roundLabel: fx.roundLabel.slice(0, 48),
        format: 'Custom',
        oversLimit: 15,
        ballsPerOver: 6,
        powerplayOvers: 4,
        status: completedPayload ? completedPayload.status : 'upcoming',
        teamAId,
        teamBId,
        teamAName: teamAName.slice(0, 64),
        teamBName: teamBName.slice(0, 64),
        teamAShort: teamAShort.slice(0, 8),
        teamBShort: teamBShort.slice(0, 8),
        venue: 'KV Ground',
        city: DCPL_CITY,
        scheduledAt: `${fx.date} ${fx.time}`,
        umpireName: fx.umpireName.slice(0, 64),
        scorerName: (completedPayload?.scorerName || fx.scorerNote).slice(0, 64),
        ownerId: uid,
        scorerIds: [uid],
        tossWinnerId: completedPayload?.tossWinnerId || '',
        tossDecision: completedPayload?.tossDecision || '',
        playingXIA: completedPayload?.playingXIA || playingXIA,
        playingXIB: completedPayload?.playingXIB || playingXIB,
        activePlayers: completedPayload?.activePlayers || activePlayers,
        ...(completedPayload
          ? {
              resultText: completedPayload.resultText,
              winnerTeamId: completedPayload.winnerTeamId,
              playerOfMatch: completedPayload.playerOfMatch,
              summary: completedPayload.summary,
              officialScorecard: completedPayload.officialScorecard,
            }
          : {}),
        isSeeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // 4. Idempotent sentinel document (117th write — safely within 500-op Firestore batch limit)
    batch.set(doc(db, 'meta', DCPL_META_DOC_ID), {
      importedBy: uid,
      tournamentId: DCPL_TOURNAMENT_ID,
      teamsCount: DCPL_TEAMS.length,
      playersCount: DCPL_TEAMS.length * 15,
      matchesCount: DCPL_FIXTURES.length,
      importedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      imported: true,
      message: 'DCPL-2026 Season-4 imported: 6 teams, 90 players & 19 fixtures ready!',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to import DCPL-2026 Season-4.';
    handleFirestoreError(err, OperationType.WRITE, 'meta/dcpl2026Imported');
    return {
      imported: false,
      message,
    };
  }
}

export const DCPL_POSTPONED_MATCH_IDS = ['dcpl26-m01', 'dcpl26-m02', 'dcpl26-m03'] as const;

export const DCPL_POSTPONED_UPDATES: Record<string, { scheduledAt: string; roundLabel: string }> = {
  'dcpl26-m01': {
    scheduledAt: '2026-12-25 08:30',
    roundLabel: 'League · Postponed (25 Dec) · M1',
  },
  'dcpl26-m02': {
    scheduledAt: '2026-12-25 11:00',
    roundLabel: 'League · Postponed (25 Dec) · M2',
  },
  'dcpl26-m03': {
    scheduledAt: '2026-12-25 14:00',
    roundLabel: 'League · Postponed (25 Dec) · M3',
  },
};

export function hasPendingDcplPostponement(
  matches: Array<{ id: string; scheduledAt?: string }>
): boolean {
  return matches.some(
    (m) =>
      (DCPL_POSTPONED_MATCH_IDS as readonly string[]).includes(m.id) &&
      (m.scheduledAt || '').startsWith('2026-12-12')
  );
}

export async function syncDcpl2026PostponedMatches(): Promise<{ updated: boolean; message: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { updated: false, message: 'Please sign in with Google first to update the schedule.' };
  }
  if (!user.emailVerified) {
    return { updated: false, message: 'A verified Google email is required to update match schedules.' };
  }

  try {
    const batch = writeBatch(db);
    for (const mid of DCPL_POSTPONED_MATCH_IDS) {
      const target = DCPL_POSTPONED_UPDATES[mid];
      batch.update(doc(db, 'matches', mid), {
        scheduledAt: target.scheduledAt,
        roundLabel: target.roundLabel,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'tournaments', DCPL_TOURNAMENT_ID), {
      startDate: '2026-12-13',
      description:
        'All Icons at One Place · Play Together Build Friendship · 15-over league + playoffs at KV Ground (12 Dec fixtures postponed to 25 Dec). Ground Pre: 1st match teams · Sound S/s: DLOMI by 1st match · Closing: Last match teams. All Rights Reserved with DCPL Committee.',
    });

    await batch.commit();
    return {
      updated: true,
      message: 'All 3 matches moved from 12 Dec to 25 Dec 2026 (08:30, 11:00, 14:00)!',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reschedule matches.';
    handleFirestoreError(err, OperationType.UPDATE, 'matches/dcpl26-m01');
    return { updated: false, message };
  }
}

const COMPLETED_IDS = DCPL_COMPLETED_MATCHES.map((m) => m.matchId);

export function hasPendingDcplScorecardSync(
  matches: Array<{ id: string; status?: string; officialScorecard?: unknown }>
): boolean {
  const dcplMatches = matches.filter((m) => COMPLETED_IDS.includes(m.id));
  if (dcplMatches.length === 0) return false;
  return dcplMatches.some((m) => m.status !== 'completed' || !m.officialScorecard);
}

/**
 * Atomic one-click sync for already-imported DCPL-2026 accounts:
 * updates tournament & team city to Hyderabad (Telangana), renames all 90
 * players with official CricHeroes names + batting hands + WK flags + exact
 * Cric-Arena career stats, and writes all 10 completed official PDF scorecards.
 */
export async function syncDcpl2026CompletedScorecards(): Promise<{ updated: boolean; message: string }> {
  const user = auth.currentUser;
  if (!user) {
    return { updated: false, message: 'Please sign in with Google first to sync scorecards.' };
  }
  if (!user.emailVerified) {
    return { updated: false, message: 'A verified Google email is required to sync match scorecards.' };
  }

  try {
    const batch = writeBatch(db);
    const careerMap = aggregateDcplPlayerCareers();

    // 1. Tournament city
    batch.update(doc(db, 'tournaments', DCPL_TOURNAMENT_ID), {
      city: DCPL_CITY,
    });

    // 2. 6 teams — full captain names & city
    for (const [teamId, captainName] of Object.entries(DCPL_CAPTAIN_UPDATES)) {
      batch.update(doc(db, 'teams', teamId), {
        city: DCPL_CITY,
        captainName: captainName.slice(0, 64),
      });
    }

    // 3. All 90 player profiles — names, batting hands, WK flags, exact Cric-Arena career totals
    for (const prof of DCPL_PLAYER_UPDATES) {
      const c = careerMap.get(prof.id);
      batch.update(doc(db, 'players', prof.id), {
        name: prof.name.slice(0, 64),
        role: prof.isKeeper ? 'Wicketkeeper' : 'All-Rounder',
        battingStyle: prof.battingStyle,
        isKeeper: prof.isKeeper,
        matches: c?.matches || 0,
        inningsBatted: c?.inningsBatted || 0,
        notOuts: c?.notOuts || 0,
        runs: c?.runs || 0,
        ballsFaced: c?.ballsFaced || 0,
        fours: c?.fours || 0,
        sixes: c?.sixes || 0,
        fifties: c?.fifties || 0,
        hundreds: c?.hundreds || 0,
        highestScore: c?.highestScore || 0,
        wickets: c?.wickets || 0,
        runsConceded: c?.runsConceded || 0,
        ballsBowled: c?.ballsBowled || 0,
        bestBowlingWickets: c?.bestBowlingWickets || 0,
        bestBowlingRuns: c?.bestBowlingRuns || 0,
      });
    }

    // 4. All completed matches (dcpl26-m01, dcpl26-m04..m12)
    for (const seed of DCPL_COMPLETED_MATCHES) {
      const payload = buildMatchCompletionPayload(seed);
      batch.update(doc(db, 'matches', seed.matchId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }

    // 5. Remaining unplayed DCPL fixtures city sync
    const completedSet = new Set(COMPLETED_IDS);
    for (const fx of DCPL_FIXTURES) {
      if (completedSet.has(fx.id)) continue;
      batch.update(doc(db, 'matches', fx.id), {
        city: DCPL_CITY,
        updatedAt: serverTimestamp(),
      });
    }

    // 6. Sentinel record (1 + 6 + 90 + 19 + 1 = 117 writes, well inside 500-op Firestore batch cap)
    const metaSnap = await getDoc(doc(db, 'meta', DCPL_SCORECARDS_META_DOC_ID));
    if (!metaSnap.exists()) {
      batch.set(doc(db, 'meta', DCPL_SCORECARDS_META_DOC_ID), {
        syncedBy: user.uid,
        matchesSynced: DCPL_COMPLETED_MATCHES.length,
        playersUpdated: DCPL_PLAYER_UPDATES.length,
        syncedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      updated: true,
      message: `Synced ${DCPL_COMPLETED_MATCHES.length} completed scorecards, updated 90 player names & live Cric-Arena standings!`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to sync DCPL-2026 scorecards.';
    handleFirestoreError(err, OperationType.WRITE, 'matches/dcpl26-m04');
    return { updated: false, message };
  }
}

export async function syncDcpl2026Logos(): Promise<{ updated: boolean; message: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in as admin to sync logos.');

  try {
    const batch = writeBatch(db);
    let count = 0;

    const tourSnap = await getDoc(doc(db, 'tournaments', DCPL_TOURNAMENT_ID));
    if (tourSnap.exists()) {
      batch.update(doc(db, 'tournaments', DCPL_TOURNAMENT_ID), {
        logoDataUrl: DCPL_TOURNAMENT_LOGO_URL,
      });
      count += 1;
    }

    for (const team of DCPL_TEAMS) {
      const tSnap = await getDoc(doc(db, 'teams', team.id));
      const logoUrl = DCPL_TEAM_LOGOS_BY_KEY[team.key];
      if (tSnap.exists() && logoUrl) {
        batch.update(doc(db, 'teams', team.id), {
          logoDataUrl: logoUrl,
        });
        count += 1;
      }
    }

    if (count === 0) {
      return { updated: false, message: 'No DCPL-2026 team or tournament documents found yet.' };
    }

    await batch.commit();
    return {
      updated: true,
      message: `Synced ${count} official DCPL-2026 logos to Firestore.`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to sync logos.';
    handleFirestoreError(err, OperationType.WRITE, `tournaments/${DCPL_TOURNAMENT_ID}`);
    return { updated: false, message };
  }
}

