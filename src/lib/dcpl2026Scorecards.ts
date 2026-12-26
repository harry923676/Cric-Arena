import type {
  OfficialBatterRow,
  OfficialBowlerRow,
  OfficialFoWRow,
  OfficialInningsCard,
  OfficialScorecard,
} from '../types';

export const DCPL_SCORECARDS_META_DOC_ID = 'dcpl2026ScorecardsSynced';
export const DCPL_CITY = 'Hyderabad (Telangana)';

export interface PlayerProfileUpdate {
  id: string;
  name: string;
  teamId: string;
  teamName: string;
  battingStyle: string;
  isKeeper: boolean;
}

/**
 * Full 90-slot mapping from auction sheet IDs to official CricHeroes names,
 * batting hands, and wicketkeeper flags (mapping the 6 unmatched nicknames
 * onto the corresponding unused squad slots per user confirmation).
 */
export const DCPL_PLAYER_UPDATES: PlayerProfileUpdate[] = [
  // KUSHA (15)
  { id: 'dcpl26-pl-kusha-01', name: 'Manjeet Yadav', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-02', name: 'Vaibhav', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-03', name: 'Purushottam Bhovare', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-04', name: 'Rahul Kumar (S)', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-05', name: 'Deepak Sheokand', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'LHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-06', name: 'S B Hemantha Kumara', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-kusha-07', name: 'Amit Singh', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-08', name: 'Kamlesh Kumar', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-09', name: 'Sujit Kumar Reddy', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-10', name: 'Rahul Kumar', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-11', name: 'Sateesh Patel', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-12', name: 'Ashutosh Himanshu', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-13', name: 'Shubham Kumar', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-kusha-14', name: 'Rajkumar', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-kusha-15', name: 'K Venkat Sai Kumar', teamId: 'dcpl26-team-kusha', teamName: 'KUSHA', battingStyle: 'RHB', isKeeper: false },

  // ASTRA (15)
  { id: 'dcpl26-pl-astra-01', name: 'Manish Badwani', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-02', name: 'Kamlesh Sahu', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-03', name: 'Santanu Bera', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-astra-04', name: 'Amaresh', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-05', name: 'Md Sadik', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-06', name: 'Deepraj', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-07', name: 'Arunish', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-08', name: 'Trilok Swarnkar', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-09', name: 'Rakesh Drdl', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-10', name: 'Dipanshu', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-astra-11', name: 'Baraiya Ajaykumar', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-12', name: 'Bhushan', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-astra-13', name: 'Brijesh Kumar (Mirzapur)', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-astra-14', name: 'Anil Kr', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-astra-15', name: 'Md Alam', teamId: 'dcpl26-team-astra', teamName: 'ASTRA', battingStyle: 'RHB', isKeeper: false },

  // AKASH (15)
  { id: 'dcpl26-pl-akash-01', name: 'Dileep Kumar', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-02', name: 'Dipu Ray', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-akash-03', name: 'Swapnil Shelaki', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-04', name: 'Prashant Borkar', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-05', name: 'Suman Kumar Cep10', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-akash-06', name: 'Srikanth Yadav', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-07', name: 'Abhishek Anand', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-akash-08', name: 'Surajit Bhakat', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-09', name: 'Ranjan Kumar', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-10', name: 'Jai Prakash', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-11', name: 'Pukar Kr', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-12', name: 'UK 07', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-13', name: 'Sachin Dev Pandey', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-14', name: 'Govind Kr', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-akash-15', name: 'Selva Raj', teamId: 'dcpl26-team-akash', teamName: 'AKASH', battingStyle: '', isKeeper: false },

  // VISHNU (15)
  { id: 'dcpl26-pl-vishnu-01', name: 'M Rakesh Drdl', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-02', name: 'Vinod Tiwari', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-03', name: 'Raviteja C', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-04', name: 'Vardhanam Sir', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-vishnu-05', name: 'Naveen Namdeo', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-06', name: 'Ganesh Vasantala', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-07', name: 'Kalyan Das', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-vishnu-08', name: 'Pankaj Gairola', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-09', name: 'Preetam', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-10', name: 'Sandeep Drdl', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'LHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-11', name: 'Vinay Bihari', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-12', name: 'Saurabh R', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-13', name: 'Samvirt', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-14', name: 'Gaurav Sc B Chess', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-vishnu-15', name: 'M Ganesh Kumar', teamId: 'dcpl26-team-vishnu', teamName: 'VISHNU', battingStyle: 'RHB', isKeeper: false },

  // STAR (15)
  { id: 'dcpl26-pl-star-01', name: 'Prashant P S', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-02', name: 'Brijesh Tiwari', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-03', name: 'Mukesh Meena', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-04', name: 'Commander Saibaba', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-05', name: 'Krishna Kumar', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-star-06', name: 'Sudam M', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-star-07', name: 'Roshan Kumar Patel', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-08', name: 'Pankaj', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-09', name: 'Gunjesh Kumar', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-10', name: 'Pawan Paji', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-11', name: 'Nanak Kumar', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'LHB', isKeeper: false },
  { id: 'dcpl26-pl-star-12', name: 'Rahul Kumar', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-13', name: 'Kannan S', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-star-14', name: 'Naresh Thandra', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'LHB', isKeeper: false },
  { id: 'dcpl26-pl-star-15', name: 'Samit Kumar Verma', teamId: 'dcpl26-team-star', teamName: 'STAR', battingStyle: 'RHB', isKeeper: false },

  // RUDRAM (15)
  { id: 'dcpl26-pl-rudram-01', name: 'G Manoj Kumar', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-02', name: 'Mrinal', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'LHB', isKeeper: true },
  { id: 'dcpl26-pl-rudram-03', name: 'Vittal Dongri', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-04', name: 'No18', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-05', name: 'Janjir Dabhi', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-06', name: 'Rajnish Kumar Upadhyay', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-07', name: 'Mohit Jio', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-rudram-08', name: 'Sadanand Navy', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-09', name: 'Mantosh', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: true },
  { id: 'dcpl26-pl-rudram-10', name: 'Kamaliya Drdl Mt', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-11', name: 'B Pydi Raju', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-12', name: 'Md Israfil', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: '', isKeeper: false },
  { id: 'dcpl26-pl-rudram-13', name: 'Gautam Kumar Das', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-14', name: 'Venkatesh Yadav', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
  { id: 'dcpl26-pl-rudram-15', name: 'Sub Abhijit Bhowmick', teamId: 'dcpl26-team-rudram', teamName: 'RUDRAM', battingStyle: 'RHB', isKeeper: false },
];

export const DCPL_CAPTAIN_UPDATES: Record<string, string> = {
  'dcpl26-team-kusha': 'Manjeet Yadav',
  'dcpl26-team-astra': 'Manish Badwani',
  'dcpl26-team-akash': 'Dileep Kumar',
  'dcpl26-team-vishnu': 'M Rakesh Drdl',
  'dcpl26-team-star': 'Prashant P S',
  'dcpl26-team-rudram': 'G Manoj Kumar',
};

const PLAYER_NAME_BY_ID = new Map(DCPL_PLAYER_UPDATES.map((p) => [p.id, p.name]));

function oversToBalls(overs: string): number {
  const [ovStr, ballStr] = overs.split('.');
  return Number(ovStr || 0) * 6 + Number(ballStr || 0);
}

interface RawBat {
  pid: string;
  dismissal: string;
  r: number;
  b: number;
  f4: number;
  s6: number;
  notOut?: boolean;
  retiredHurt?: boolean;
}

interface RawBowl {
  pid: string;
  o: string;
  m: number;
  r: number;
  w: number;
  dots: number;
  f4: number;
  s6: number;
  wd: number;
  nb: number;
}

interface RawFoW {
  w: number;
  score: number;
  ov: string;
  batter: string;
}

interface RawInnings {
  innings: 1 | 2;
  teamId: string;
  teamName: string;
  captainName: string;
  runs: number;
  wickets: number;
  overs: string;
  extras: { wd?: number; nb?: number; b?: number; lb?: number; p?: number };
  batters: RawBat[];
  bowlers: RawBowl[];
  fow: RawFoW[];
  didNotBatIds: string[];
}

export interface CompletedDcplMatchSeed {
  matchId: string;
  tossWinnerId: string;
  tossDecision: 'bat' | 'bowl';
  winnerTeamId: string;
  resultText: string;
  scorerName?: string;
  playingXIByTeam: Record<string, string[]>;
  innings1: RawInnings;
  innings2: RawInnings;
}

const TEAM_NAME = {
  kusha: 'KUSHA',
  astra: 'ASTRA',
  akash: 'AKASH',
  vishnu: 'VISHNU',
  star: 'STAR',
  rudram: 'RUDRAM',
};

const TEAM_ID = {
  kusha: 'dcpl26-team-kusha',
  astra: 'dcpl26-team-astra',
  akash: 'dcpl26-team-akash',
  vishnu: 'dcpl26-team-vishnu',
  star: 'dcpl26-team-star',
  rudram: 'dcpl26-team-rudram',
};

export const DCPL_COMPLETED_MATCHES: CompletedDcplMatchSeed[] = [
  // ── Match 1 (Postponed from 12 Dec → 25 Dec): Scorecard_29200050_Clean — 2026-12-25 — AKASH vs ASTRA ──
  {
    matchId: 'dcpl26-m01',
    tossWinnerId: TEAM_ID.astra,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.akash,
    resultText: 'AKASH won by 23 runs',
    scorerName: 'Amit Singh',
    playingXIByTeam: {
      [TEAM_ID.astra]: [
        'dcpl26-pl-astra-04', 'dcpl26-pl-astra-07', 'dcpl26-pl-astra-11', 'dcpl26-pl-astra-12',
        'dcpl26-pl-astra-13', 'dcpl26-pl-astra-06', 'dcpl26-pl-astra-02', 'dcpl26-pl-astra-09',
        'dcpl26-pl-astra-15', 'dcpl26-pl-astra-05', 'dcpl26-pl-astra-01', 'dcpl26-pl-astra-03',
      ],
      [TEAM_ID.akash]: [
        'dcpl26-pl-akash-01', 'dcpl26-pl-akash-02', 'dcpl26-pl-akash-04', 'dcpl26-pl-akash-11',
        'dcpl26-pl-akash-13', 'dcpl26-pl-akash-06', 'dcpl26-pl-akash-12', 'dcpl26-pl-akash-07',
        'dcpl26-pl-akash-05', 'dcpl26-pl-akash-08', 'dcpl26-pl-akash-10', 'dcpl26-pl-akash-03',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.akash,
      teamName: TEAM_NAME.akash,
      captainName: 'Dileep Kumar',
      runs: 123,
      wickets: 5,
      overs: '15.0',
      extras: { wd: 7, b: 1 },
      batters: [
        { pid: 'dcpl26-pl-akash-02', dismissal: 'st †Bhushan b Arunish', r: 15, b: 22, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-akash-11', dismissal: 'c Manish Badwani b Kamlesh Sahu', r: 4, b: 5, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-01', dismissal: 'run out †Bhushan', r: 21, b: 20, f4: 3, s6: 0 },
        { pid: 'dcpl26-pl-akash-13', dismissal: 'not out', r: 47, b: 22, f4: 3, s6: 3, notOut: true },
        { pid: 'dcpl26-pl-akash-12', dismissal: 'c Arunish b Baraiya Ajaykumar', r: 6, b: 6, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-akash-06', dismissal: 'run out Arunish / Manish Badwani', r: 22, b: 15, f4: 2, s6: 0 },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-astra-01', o: '3', m: 0, r: 17, w: 0, dots: 8, f4: 1, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-astra-02', o: '3', m: 0, r: 28, w: 1, dots: 3, f4: 2, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-astra-04', o: '3', m: 0, r: 38, w: 0, dots: 3, f4: 6, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-astra-07', o: '2', m: 0, r: 11, w: 1, dots: 6, f4: 0, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-astra-06', o: '1', m: 0, r: 6, w: 0, dots: 2, f4: 0, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-astra-11', o: '3', m: 0, r: 22, w: 1, dots: 6, f4: 1, s6: 0, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 6, ov: '1.2', batter: 'Pukar Kr' },
        { w: 2, score: 35, ov: '6.3', batter: 'Dipu Ray' },
        { w: 3, score: 52, ov: '8.5', batter: 'Dileep Kumar' },
        { w: 4, score: 70, ov: '10.4', batter: 'UK 07' },
        { w: 5, score: 123, ov: '15.0', batter: 'Srikanth Yadav' },
      ],
      didNotBatIds: [
        'dcpl26-pl-akash-07', 'dcpl26-pl-akash-10', 'dcpl26-pl-akash-08',
        'dcpl26-pl-akash-05', 'dcpl26-pl-akash-04',
      ],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.astra,
      teamName: TEAM_NAME.astra,
      captainName: 'Manish Badwani',
      runs: 100,
      wickets: 8,
      overs: '15.0',
      extras: { wd: 9, b: 1, nb: 1 },
      batters: [
        { pid: 'dcpl26-pl-astra-04', dismissal: 'c Dileep Kumar b Dipu Ray', r: 25, b: 16, f4: 5, s6: 0 },
        { pid: 'dcpl26-pl-astra-13', dismissal: 'c Suman Kumar Cep10 b UK 07', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-09', dismissal: 'c Sachin Dev Pandey b Dipu Ray', r: 2, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-01', dismissal: 'c †Abhishek Anand b UK 07', r: 20, b: 27, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-astra-06', dismissal: 'c †Abhishek Anand b Surajit Bhakat', r: 1, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-07', dismissal: 'c Suman Kumar Cep10 b Srikanth Yadav', r: 7, b: 12, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-astra-11', dismissal: 'b Sachin Dev Pandey', r: 11, b: 11, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-astra-02', dismissal: 'b Srikanth Yadav', r: 10, b: 6, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-astra-12', dismissal: 'not out', r: 12, b: 6, f4: 1, s6: 1, notOut: true },
        { pid: 'dcpl26-pl-astra-15', dismissal: 'not out', r: 1, b: 1, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-akash-12', o: '3', m: 0, r: 25, w: 2, dots: 7, f4: 3, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-13', o: '3', m: 0, r: 27, w: 1, dots: 8, f4: 4, s6: 0, wd: 4, nb: 0 },
        { pid: 'dcpl26-pl-akash-02', o: '3', m: 0, r: 17, w: 2, dots: 10, f4: 2, s6: 0, wd: 1, nb: 1 },
        { pid: 'dcpl26-pl-akash-08', o: '3', m: 0, r: 12, w: 1, dots: 12, f4: 1, s6: 0, wd: 3, nb: 0 },
        { pid: 'dcpl26-pl-akash-06', o: '3', m: 0, r: 18, w: 2, dots: 8, f4: 0, s6: 1, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 1, ov: '0.4', batter: 'Brijesh Kumar (Mirzapur)' },
        { w: 2, score: 17, ov: '2.2', batter: 'Rakesh Drdl' },
        { w: 3, score: 32, ov: '4.2', batter: 'Amaresh' },
        { w: 4, score: 37, ov: '5.5', batter: 'Deepraj' },
        { w: 5, score: 47, ov: '8.1', batter: 'Arunish' },
        { w: 6, score: 73, ov: '11.5', batter: 'Baraiya Ajaykumar' },
        { w: 7, score: 86, ov: '13.0', batter: 'Kamlesh Sahu' },
        { w: 8, score: 95, ov: '14.4', batter: 'Manish Badwani' },
      ],
      didNotBatIds: ['dcpl26-pl-astra-05'],
    },
  },

  // ── Match 4: Scorecard_28831629 — 2026-12-13 — KUSHA vs RUDRAM ──
  {
    matchId: 'dcpl26-m04',
    tossWinnerId: TEAM_ID.rudram,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.rudram,
    resultText: 'RUDRAM won by 6 wickets',
    scorerName: 'Govind Kr',
    playingXIByTeam: {
      [TEAM_ID.kusha]: [
        'dcpl26-pl-kusha-01', 'dcpl26-pl-kusha-07', 'dcpl26-pl-kusha-08', 'dcpl26-pl-kusha-10',
        'dcpl26-pl-kusha-11', 'dcpl26-pl-kusha-09', 'dcpl26-pl-kusha-12', 'dcpl26-pl-kusha-03',
        'dcpl26-pl-kusha-06', 'dcpl26-pl-kusha-02', 'dcpl26-pl-kusha-15', 'dcpl26-pl-kusha-04',
      ],
      [TEAM_ID.rudram]: [
        'dcpl26-pl-rudram-01', 'dcpl26-pl-rudram-11', 'dcpl26-pl-rudram-05', 'dcpl26-pl-rudram-10',
        'dcpl26-pl-rudram-09', 'dcpl26-pl-rudram-06', 'dcpl26-pl-rudram-08', 'dcpl26-pl-rudram-15',
        'dcpl26-pl-rudram-14', 'dcpl26-pl-rudram-07', 'dcpl26-pl-rudram-04', 'dcpl26-pl-rudram-02',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.kusha,
      teamName: TEAM_NAME.kusha,
      captainName: 'Manjeet Yadav',
      runs: 129,
      wickets: 8,
      overs: '15.0',
      extras: { wd: 4 },
      batters: [
        { pid: 'dcpl26-pl-kusha-07', dismissal: 'c&b Janjir Dabhi', r: 28, b: 12, f4: 2, s6: 2 },
        { pid: 'dcpl26-pl-kusha-06', dismissal: 'b G Manoj Kumar', r: 4, b: 6, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-kusha-03', dismissal: 'b B Pydi Raju', r: 26, b: 23, f4: 3, s6: 1 },
        { pid: 'dcpl26-pl-kusha-09', dismissal: 'run out †Mantosh / No18', r: 37, b: 20, f4: 3, s6: 2 },
        { pid: 'dcpl26-pl-kusha-10', dismissal: 'c No18 b Janjir Dabhi', r: 2, b: 3, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-11', dismissal: 'c Mantosh b Rajnish Kumar Upadhyay', r: 25, b: 14, f4: 2, s6: 2 },
        { pid: 'dcpl26-pl-kusha-02', dismissal: 'b B Pydi Raju', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-01', dismissal: 'not out', r: 2, b: 7, f4: 0, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-kusha-04', dismissal: 'run out †Mantosh', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-12', dismissal: 'not out', r: 1, b: 2, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-rudram-11', o: '3', m: 0, r: 23, w: 2, dots: 7, f4: 1, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-rudram-01', o: '3', m: 0, r: 28, w: 1, dots: 7, f4: 3, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-rudram-05', o: '3', m: 0, r: 19, w: 2, dots: 9, f4: 1, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-10', o: '2', m: 0, r: 25, w: 0, dots: 3, f4: 2, s6: 2, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-07', o: '2', m: 0, r: 17, w: 0, dots: 6, f4: 2, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-06', o: '2', m: 0, r: 17, w: 1, dots: 7, f4: 2, s6: 1, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 18, ov: '1.5', batter: 'S B Hemantha Kumara' },
        { w: 2, score: 50, ov: '4.4', batter: 'Amit Singh' },
        { w: 3, score: 91, ov: '9.2', batter: 'Purushottam Bhovare' },
        { w: 4, score: 96, ov: '10.1', batter: 'Rahul Kumar' },
        { w: 5, score: 102, ov: '11.4', batter: 'Sujit Kumar Reddy' },
        { w: 6, score: 102, ov: '11.5', batter: 'Vaibhav' },
        { w: 7, score: 127, ov: '13.4', batter: 'Sateesh Patel' },
        { w: 8, score: 128, ov: '14.4', batter: 'Rahul Kumar (S)' },
      ],
      didNotBatIds: ['dcpl26-pl-kusha-08', 'dcpl26-pl-kusha-15'],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.rudram,
      teamName: TEAM_NAME.rudram,
      captainName: 'G Manoj Kumar',
      runs: 132,
      wickets: 4,
      overs: '12.2',
      extras: { wd: 15, nb: 1 },
      batters: [
        { pid: 'dcpl26-pl-rudram-09', dismissal: 'c Ashutosh Himanshu b Kamlesh Kumar', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-rudram-04', dismissal: 'c Rahul Kumar b Kamlesh Kumar', r: 5, b: 9, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-rudram-15', dismissal: 'c K Venkat Sai Kumar b Sujit Kumar Reddy', r: 66, b: 40, f4: 3, s6: 6 },
        { pid: 'dcpl26-pl-rudram-05', dismissal: 'c S B Hemantha Kumara b Amit Singh', r: 31, b: 14, f4: 4, s6: 2 },
        { pid: 'dcpl26-pl-rudram-01', dismissal: 'not out', r: 10, b: 10, f4: 1, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-rudram-10', dismissal: 'not out', r: 4, b: 1, f4: 1, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-kusha-08', o: '2', m: 0, r: 28, w: 2, dots: 7, f4: 1, s6: 2, wd: 5, nb: 1 },
        { pid: 'dcpl26-pl-kusha-12', o: '3', m: 0, r: 23, w: 0, dots: 7, f4: 3, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-kusha-01', o: '3', m: 0, r: 37, w: 0, dots: 6, f4: 3, s6: 3, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-kusha-07', o: '1', m: 0, r: 12, w: 1, dots: 2, f4: 1, s6: 0, wd: 5, nb: 0 },
        { pid: 'dcpl26-pl-kusha-10', o: '2', m: 0, r: 23, w: 0, dots: 4, f4: 0, s6: 3, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-kusha-11', o: '1', m: 0, r: 4, w: 0, dots: 3, f4: 0, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-kusha-09', o: '0.2', m: 0, r: 5, w: 1, dots: 1, f4: 1, s6: 0, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 2, ov: '0.1', batter: 'Mantosh' },
        { w: 2, score: 14, ov: '2.3', batter: 'No18' },
        { w: 3, score: 61, ov: '5.3', batter: 'Janjir Dabhi' },
        { w: 4, score: 127, ov: '12.1', batter: 'Sub Abhijit Bhowmick' },
      ],
      didNotBatIds: [
        'dcpl26-pl-rudram-11', 'dcpl26-pl-rudram-07', 'dcpl26-pl-rudram-14',
        'dcpl26-pl-rudram-08', 'dcpl26-pl-rudram-06',
      ],
    },
  },

  // ── Match 5: Scorecard_28831651 — 2026-12-13 — VISHNU vs AKASH ──
  {
    matchId: 'dcpl26-m05',
    tossWinnerId: TEAM_ID.akash,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.vishnu,
    resultText: 'VISHNU won by 16 runs',
    playingXIByTeam: {
      [TEAM_ID.vishnu]: [
        'dcpl26-pl-vishnu-05', 'dcpl26-pl-vishnu-06', 'dcpl26-pl-vishnu-14', 'dcpl26-pl-vishnu-07',
        'dcpl26-pl-vishnu-08', 'dcpl26-pl-vishnu-10', 'dcpl26-pl-vishnu-04', 'dcpl26-pl-vishnu-11',
        'dcpl26-pl-vishnu-03', 'dcpl26-pl-vishnu-13', 'dcpl26-pl-vishnu-02',
      ],
      [TEAM_ID.akash]: [
        'dcpl26-pl-akash-01', 'dcpl26-pl-akash-02', 'dcpl26-pl-akash-04', 'dcpl26-pl-akash-11',
        'dcpl26-pl-akash-13', 'dcpl26-pl-akash-06', 'dcpl26-pl-akash-12', 'dcpl26-pl-akash-07',
        'dcpl26-pl-akash-09', 'dcpl26-pl-akash-03', 'dcpl26-pl-akash-14',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.vishnu,
      teamName: TEAM_NAME.vishnu,
      captainName: 'Naveen Namdeo',
      runs: 123,
      wickets: 9,
      overs: '15.0',
      extras: { wd: 9, nb: 1, b: 1 },
      batters: [
        { pid: 'dcpl26-pl-vishnu-07', dismissal: 'c Srikanth Yadav b UK 07', r: 36, b: 27, f4: 6, s6: 1 },
        { pid: 'dcpl26-pl-vishnu-08', dismissal: 'c Sachin Dev Pandey b Srikanth Yadav', r: 15, b: 14, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-13', dismissal: 'b UK 07', r: 31, b: 21, f4: 2, s6: 1 },
        { pid: 'dcpl26-pl-vishnu-10', dismissal: 'b UK 07', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-14', dismissal: 'retired out', r: 2, b: 7, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-06', dismissal: 'b Srikanth Yadav', r: 16, b: 9, f4: 1, s6: 1 },
        { pid: 'dcpl26-pl-vishnu-11', dismissal: 'b Sachin Dev Pandey', r: 9, b: 5, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-04', dismissal: 'b Srikanth Yadav', r: 3, b: 3, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-02', dismissal: 'not out', r: 0, b: 1, f4: 0, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-vishnu-05', dismissal: 'run out Abhishek Anand', r: 0, b: 2, f4: 0, s6: 0 },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-akash-13', o: '3', m: 0, r: 28, w: 1, dots: 7, f4: 4, s6: 0, wd: 4, nb: 0 },
        { pid: 'dcpl26-pl-akash-12', o: '3', m: 0, r: 19, w: 3, dots: 10, f4: 2, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-06', o: '3', m: 0, r: 24, w: 3, dots: 9, f4: 3, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-akash-04', o: '3', m: 0, r: 30, w: 0, dots: 6, f4: 3, s6: 1, wd: 3, nb: 0 },
        { pid: 'dcpl26-pl-akash-02', o: '2', m: 0, r: 15, w: 0, dots: 5, f4: 1, s6: 0, wd: 0, nb: 1 },
        { pid: 'dcpl26-pl-akash-11', o: '1', m: 0, r: 6, w: 0, dots: 2, f4: 0, s6: 0, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 42, ov: '5.3', batter: 'Pankaj Gairola' },
        { w: 2, score: 58, ov: '7.3', batter: 'Kalyan Das' },
        { w: 3, score: 58, ov: '7.5', batter: 'Sandeep Drdl' },
        { w: 4, score: 77, ov: '10.4', batter: 'Gaurav Sc B Chess' },
        { w: 5, score: 99, ov: '12.2', batter: 'Samvirt' },
        { w: 6, score: 111, ov: '13.3', batter: 'Vinay Bihari' },
        { w: 7, score: 121, ov: '14.2', batter: 'Ganesh Vasantala' },
        { w: 8, score: 122, ov: '14.4', batter: 'Vardhanam Sir' },
        { w: 9, score: 123, ov: '15.0', batter: 'Naveen Namdeo' },
      ],
      didNotBatIds: ['dcpl26-pl-vishnu-03'],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.akash,
      teamName: TEAM_NAME.akash,
      captainName: 'Dileep Kumar',
      runs: 107,
      wickets: 10,
      overs: '15.0',
      extras: { wd: 11 },
      batters: [
        { pid: 'dcpl26-pl-akash-01', dismissal: 'retired out', r: 22, b: 26, f4: 3, s6: 0 },
        { pid: 'dcpl26-pl-akash-11', dismissal: 'c Sandeep Drdl b Naveen Namdeo', r: 6, b: 3, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-akash-02', dismissal: 'c Samvirt b Naveen Namdeo', r: 4, b: 7, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-03', dismissal: 'c Ganesh Vasantala b Vinod Tiwari', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-akash-13', dismissal: 'c Kalyan Das b Vinod Tiwari', r: 29, b: 22, f4: 1, s6: 2 },
        { pid: 'dcpl26-pl-akash-12', dismissal: 'c Vardhanam Sir b Vinod Tiwari', r: 9, b: 5, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-akash-06', dismissal: 'c Vardhanam Sir b Ganesh Vasantala', r: 12, b: 8, f4: 1, s6: 1 },
        { pid: 'dcpl26-pl-akash-09', dismissal: 'c Samvirt b Sandeep Drdl', r: 6, b: 3, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-07', dismissal: 'run out †Kalyan Das / Ganesh Vasantala', r: 7, b: 7, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-04', dismissal: 'not out', r: 1, b: 1, f4: 0, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-akash-14', dismissal: 'st †Vardhanam Sir b Naveen Namdeo', r: 0, b: 6, f4: 0, s6: 0 },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-vishnu-05', o: '3', m: 0, r: 17, w: 3, dots: 13, f4: 2, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-06', o: '3', m: 0, r: 21, w: 1, dots: 12, f4: 2, s6: 1, wd: 4, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-02', o: '3', m: 0, r: 17, w: 3, dots: 10, f4: 1, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-13', o: '3', m: 0, r: 17, w: 0, dots: 8, f4: 1, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-08', o: '1', m: 0, r: 16, w: 0, dots: 2, f4: 0, s6: 2, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-10', o: '2', m: 0, r: 19, w: 1, dots: 1, f4: 2, s6: 0, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 7, ov: '0.4', batter: 'Pukar Kr' },
        { w: 2, score: 25, ov: '2.5', batter: 'Dipu Ray' },
        { w: 3, score: 28, ov: '4.3', batter: 'Swapnil Shelaki' },
        { w: 4, score: 62, ov: '9.0', batter: 'Dileep Kumar' },
        { w: 5, score: 76, ov: '10.2', batter: 'UK 07' },
        { w: 6, score: 77, ov: '11.0', batter: 'Sachin Dev Pandey' },
        { w: 7, score: 84, ov: '11.4', batter: 'Ranjan Kumar' },
        { w: 8, score: 104, ov: '13.5', batter: 'Srikanth Yadav' },
        { w: 9, score: 106, ov: '14.0', batter: 'Abhishek Anand' },
        { w: 10, score: 107, ov: '15.0', batter: 'Govind Kr' },
      ],
      didNotBatIds: [],
    },
  },

  // ── Match 6: Scorecard_28924497 — 2026-12-13 — ASTRA vs STAR ──
  {
    matchId: 'dcpl26-m06',
    tossWinnerId: TEAM_ID.astra,
    tossDecision: 'bat',
    winnerTeamId: TEAM_ID.astra,
    resultText: 'ASTRA won by 27 runs',
    scorerName: 'Vinay Bihari',
    playingXIByTeam: {
      [TEAM_ID.astra]: [
        'dcpl26-pl-astra-04', 'dcpl26-pl-astra-07', 'dcpl26-pl-astra-11', 'dcpl26-pl-astra-12',
        'dcpl26-pl-astra-13', 'dcpl26-pl-astra-06', 'dcpl26-pl-astra-02', 'dcpl26-pl-astra-09',
        'dcpl26-pl-astra-08', 'dcpl26-pl-astra-05', 'dcpl26-pl-astra-03', 'dcpl26-pl-astra-01',
      ],
      [TEAM_ID.star]: [
        'dcpl26-pl-star-01', 'dcpl26-pl-star-04', 'dcpl26-pl-star-09', 'dcpl26-pl-star-13',
        'dcpl26-pl-star-05', 'dcpl26-pl-star-03', 'dcpl26-pl-star-11', 'dcpl26-pl-star-08',
        'dcpl26-pl-star-10', 'dcpl26-pl-star-12', 'dcpl26-pl-star-02', 'dcpl26-pl-star-07',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.astra,
      teamName: TEAM_NAME.astra,
      captainName: 'Manish Badwani',
      runs: 100,
      wickets: 9,
      overs: '15.0',
      extras: { wd: 8 },
      batters: [
        { pid: 'dcpl26-pl-astra-07', dismissal: 'b Nanak Kumar', r: 4, b: 3, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-astra-08', dismissal: 'run out Nanak Kumar', r: 1, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-09', dismissal: 'c (sub) Samit Kumar Verma b Gunjesh Kumar', r: 8, b: 12, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-astra-04', dismissal: 'c Kannan S b Gunjesh Kumar', r: 29, b: 31, f4: 5, s6: 0 },
        { pid: 'dcpl26-pl-astra-11', dismissal: 'c Pawan Paji b Mukesh Meena', r: 8, b: 4, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-astra-01', dismissal: 'c Krishna Kumar b Nanak Kumar', r: 21, b: 23, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-astra-06', dismissal: 'c Commander Saibaba b Pankaj', r: 5, b: 3, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-astra-13', dismissal: 'retired hurt', r: 10, b: 10, f4: 0, s6: 0, retiredHurt: true },
        { pid: 'dcpl26-pl-astra-02', dismissal: 'b Nanak Kumar', r: 6, b: 2, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-astra-12', dismissal: 'c&b Nanak Kumar', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-05', dismissal: 'not out', r: 0, b: 0, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-star-11', o: '3', m: 0, r: 22, w: 4, dots: 12, f4: 2, s6: 1, wd: 4, nb: 0 },
        { pid: 'dcpl26-pl-star-12', o: '3', m: 0, r: 23, w: 0, dots: 7, f4: 4, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-star-03', o: '3', m: 0, r: 19, w: 1, dots: 9, f4: 1, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-star-09', o: '3', m: 0, r: 23, w: 2, dots: 6, f4: 3, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-star-08', o: '3', m: 0, r: 13, w: 1, dots: 7, f4: 0, s6: 0, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 4, ov: '0.3', batter: 'Arunish' },
        { w: 2, score: 6, ov: '1.1', batter: 'Trilok Swarnkar' },
        { w: 3, score: 37, ov: '6.2', batter: 'Rakesh Drdl' },
        { w: 4, score: 46, ov: '7.2', batter: 'Baraiya Ajaykumar' },
        { w: 5, score: 55, ov: '9.3', batter: 'Amaresh' },
        { w: 6, score: 64, ov: '10.1', batter: 'Deepraj' },
        { w: 7, score: 90, ov: '14.0', batter: 'Brijesh Kumar (Mirzapur)' },
        { w: 8, score: 92, ov: '14.3', batter: 'Manish Badwani' },
        { w: 9, score: 92, ov: '14.4', batter: 'Bhushan' },
      ],
      didNotBatIds: ['dcpl26-pl-astra-03'],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.star,
      teamName: TEAM_NAME.star,
      captainName: 'Prashant P S',
      runs: 73,
      wickets: 10,
      overs: '14.3',
      extras: { wd: 8 },
      batters: [
        { pid: 'dcpl26-pl-star-11', dismissal: 'run out Trilok Swarnkar / Bhushan', r: 13, b: 10, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-star-04', dismissal: 'c Bhushan b Kamlesh Sahu', r: 2, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-10', dismissal: 'b Amaresh', r: 13, b: 15, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-13', dismissal: 'c Arunish b Baraiya Ajaykumar', r: 0, b: 3, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-05', dismissal: 'b Amaresh', r: 9, b: 10, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-star-12', dismissal: 'c Amaresh b Rakesh Drdl', r: 1, b: 8, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-01', dismissal: 'run out Kamlesh Sahu / Bhushan', r: 3, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-07', dismissal: 'c Bhushan b Kamlesh Sahu', r: 4, b: 13, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-03', dismissal: 'c Santanu Bera b Kamlesh Sahu', r: 14, b: 7, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-star-09', dismissal: 'c Bhushan b Manish Badwani', r: 5, b: 8, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-02', dismissal: 'not out', r: 1, b: 3, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-astra-01', o: '2.3', m: 0, r: 18, w: 1, dots: 4, f4: 2, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-astra-02', o: '3', m: 1, r: 12, w: 3, dots: 12, f4: 1, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-astra-11', o: '3', m: 0, r: 9, w: 1, dots: 10, f4: 0, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-astra-07', o: '1', m: 0, r: 11, w: 0, dots: 2, f4: 0, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-astra-09', o: '3', m: 0, r: 14, w: 1, dots: 9, f4: 1, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-astra-04', o: '2', m: 0, r: 9, w: 2, dots: 6, f4: 0, s6: 0, wd: 2, nb: 0 },
      ],
      fow: [
        { w: 1, score: 10, ov: '1.3', batter: 'Commander Saibaba' },
        { w: 2, score: 19, ov: '3.0', batter: 'Nanak Kumar' },
        { w: 3, score: 20, ov: '3.4', batter: 'Kannan S' },
        { w: 4, score: 37, ov: '6.2', batter: 'Krishna Kumar' },
        { w: 5, score: 41, ov: '8.0', batter: 'Rahul Kumar' },
        { w: 6, score: 45, ov: '8.4', batter: 'Pawan Paji' },
        { w: 7, score: 50, ov: '9.5', batter: 'Prashant P S' },
        { w: 8, score: 66, ov: '11.4', batter: 'Mukesh Meena' },
        { w: 9, score: 71, ov: '13.4', batter: 'Roshan Kumar Patel' },
        { w: 10, score: 73, ov: '14.3', batter: 'Gunjesh Kumar' },
      ],
      didNotBatIds: ['dcpl26-pl-star-08'],
    },
  },

  // ── Match 7: Scorecard_29036491 — 2026-12-19 — ASTRA vs KUSHA ──
  {
    matchId: 'dcpl26-m07',
    tossWinnerId: TEAM_ID.astra,
    tossDecision: 'bat',
    winnerTeamId: TEAM_ID.kusha,
    resultText: 'KUSHA won by 5 wickets',
    scorerName: 'Govind Kr',
    playingXIByTeam: {
      [TEAM_ID.astra]: [
        'dcpl26-pl-astra-06', 'dcpl26-pl-astra-04', 'dcpl26-pl-astra-07', 'dcpl26-pl-astra-11',
        'dcpl26-pl-astra-12', 'dcpl26-pl-astra-13', 'dcpl26-pl-astra-02', 'dcpl26-pl-astra-09',
        'dcpl26-pl-astra-08', 'dcpl26-pl-astra-15', 'dcpl26-pl-astra-05',
      ],
      [TEAM_ID.kusha]: [
        'dcpl26-pl-kusha-01', 'dcpl26-pl-kusha-07', 'dcpl26-pl-kusha-08', 'dcpl26-pl-kusha-10',
        'dcpl26-pl-kusha-11', 'dcpl26-pl-kusha-09', 'dcpl26-pl-kusha-05', 'dcpl26-pl-kusha-03',
        'dcpl26-pl-kusha-14', 'dcpl26-pl-kusha-06', 'dcpl26-pl-kusha-13',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.astra,
      teamName: TEAM_NAME.astra,
      captainName: 'Deepraj',
      runs: 98,
      wickets: 9,
      overs: '15.0',
      extras: { wd: 9 },
      batters: [
        { pid: 'dcpl26-pl-astra-07', dismissal: 'c Sujit Kumar Reddy b Manjeet Yadav', r: 12, b: 12, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-astra-08', dismissal: 'c †S B Hemantha Kumara b Sateesh Patel', r: 17, b: 23, f4: 1, s6: 1 },
        { pid: 'dcpl26-pl-astra-04', dismissal: 'c Rahul Kumar b Manjeet Yadav', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-06', dismissal: 'c S B Hemantha Kumara b Deepak Sheokand', r: 20, b: 13, f4: 2, s6: 1 },
        { pid: 'dcpl26-pl-astra-11', dismissal: 'c Sujit Kumar Reddy b Manjeet Yadav', r: 15, b: 6, f4: 2, s6: 1 },
        { pid: 'dcpl26-pl-astra-02', dismissal: 'b Manjeet Yadav', r: 1, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-09', dismissal: 'c S B Hemantha Kumara b Sujit Kumar Reddy', r: 2, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-13', dismissal: 'not out', r: 16, b: 12, f4: 2, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-astra-12', dismissal: 'c †S B Hemantha Kumara b Kamlesh Kumar', r: 4, b: 7, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-15', dismissal: 'st †S B Hemantha Kumara b Sujit Kumar Reddy', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-05', dismissal: 'not out', r: 2, b: 6, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-kusha-08', o: '3', m: 0, r: 17, w: 1, dots: 10, f4: 3, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-kusha-01', o: '3', m: 0, r: 12, w: 4, dots: 10, f4: 1, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-kusha-11', o: '3', m: 0, r: 26, w: 1, dots: 9, f4: 2, s6: 2, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-kusha-05', o: '3', m: 0, r: 28, w: 1, dots: 8, f4: 3, s6: 1, wd: 3, nb: 0 },
        { pid: 'dcpl26-pl-kusha-09', o: '3', m: 0, r: 15, w: 2, dots: 9, f4: 0, s6: 0, wd: 4, nb: 0 },
      ],
      fow: [
        { w: 1, score: 25, ov: '4.1', batter: 'Arunish' },
        { w: 2, score: 25, ov: '4.3', batter: 'Amaresh' },
        { w: 3, score: 39, ov: '6.5', batter: 'Trilok Swarnkar' },
        { w: 4, score: 60, ov: '8.2', batter: 'Baraiya Ajaykumar' },
        { w: 5, score: 62, ov: '9.0', batter: 'Kamlesh Sahu' },
        { w: 6, score: 66, ov: '10.0', batter: 'Rakesh Drdl' },
        { w: 7, score: 78, ov: '11.0', batter: 'Deepraj' },
        { w: 8, score: 87, ov: '13.0', batter: 'Bhushan' },
        { w: 9, score: 91, ov: '13.5', batter: 'Md Alam' },
      ],
      didNotBatIds: [],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.kusha,
      teamName: TEAM_NAME.kusha,
      captainName: 'Manjeet Yadav',
      runs: 101,
      wickets: 5,
      overs: '13.0',
      extras: { wd: 8 },
      batters: [
        { pid: 'dcpl26-pl-kusha-07', dismissal: 'b Amaresh', r: 19, b: 19, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-kusha-06', dismissal: 'c †Bhushan b Kamlesh Sahu', r: 2, b: 3, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-14', dismissal: 'b Amaresh', r: 11, b: 9, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-kusha-03', dismissal: 'c †Bhushan b Kamlesh Sahu', r: 11, b: 11, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-kusha-09', dismissal: 'b Amaresh', r: 9, b: 9, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-kusha-05', dismissal: 'not out', r: 14, b: 9, f4: 1, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-kusha-10', dismissal: 'not out', r: 27, b: 18, f4: 2, s6: 2, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-astra-02', o: '3', m: 0, r: 24, w: 2, dots: 7, f4: 2, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-astra-04', o: '3', m: 0, r: 14, w: 3, dots: 11, f4: 2, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-astra-11', o: '2', m: 0, r: 14, w: 0, dots: 2, f4: 0, s6: 0, wd: 3, nb: 0 },
        { pid: 'dcpl26-pl-astra-09', o: '2', m: 0, r: 31, w: 0, dots: 3, f4: 3, s6: 2, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-astra-07', o: '3', m: 0, r: 18, w: 0, dots: 6, f4: 0, s6: 1, wd: 0, nb: 0 },
      ],
      fow: [
        { w: 1, score: 5, ov: '1.0', batter: 'S B Hemantha Kumara' },
        { w: 2, score: 22, ov: '3.4', batter: 'Rajkumar' },
        { w: 3, score: 45, ov: '6.1', batter: 'Purushottam Bhovare' },
        { w: 4, score: 57, ov: '8.1', batter: 'Amit Singh' },
        { w: 5, score: 58, ov: '8.4', batter: 'Sujit Kumar Reddy' },
      ],
      didNotBatIds: ['dcpl26-pl-kusha-11', 'dcpl26-pl-kusha-08', 'dcpl26-pl-kusha-01', 'dcpl26-pl-kusha-13'],
    },
  },

  // ── Match 8: Scorecard_29041495 — 2026-12-19 — AKASH vs STAR ──
  {
    matchId: 'dcpl26-m08',
    tossWinnerId: TEAM_ID.star,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.star,
    resultText: 'STAR won by 1 wicket',
    scorerName: 'Vinay Bihari',
    playingXIByTeam: {
      [TEAM_ID.akash]: [
        'dcpl26-pl-akash-01', 'dcpl26-pl-akash-02', 'dcpl26-pl-akash-04', 'dcpl26-pl-akash-11',
        'dcpl26-pl-akash-13', 'dcpl26-pl-akash-06', 'dcpl26-pl-akash-12', 'dcpl26-pl-akash-09',
        'dcpl26-pl-akash-05', 'dcpl26-pl-akash-08', 'dcpl26-pl-akash-03', 'dcpl26-pl-akash-14',
      ],
      [TEAM_ID.star]: [
        'dcpl26-pl-star-01', 'dcpl26-pl-star-04', 'dcpl26-pl-star-09', 'dcpl26-pl-star-13',
        'dcpl26-pl-star-05', 'dcpl26-pl-star-03', 'dcpl26-pl-star-11', 'dcpl26-pl-star-08',
        'dcpl26-pl-star-10', 'dcpl26-pl-star-12', 'dcpl26-pl-star-15', 'dcpl26-pl-star-14',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.akash,
      teamName: TEAM_NAME.akash,
      captainName: 'Dileep Kumar',
      runs: 137,
      wickets: 7,
      overs: '15.0',
      extras: { wd: 12, b: 1, nb: 1 },
      batters: [
        { pid: 'dcpl26-pl-akash-02', dismissal: 'run out Prashant P S / Nanak Kumar', r: 18, b: 12, f4: 3, s6: 0 },
        { pid: 'dcpl26-pl-akash-11', dismissal: 'c Krishna Kumar b Rahul Kumar', r: 37, b: 23, f4: 6, s6: 1 },
        { pid: 'dcpl26-pl-akash-12', dismissal: 'c Samit Kumar Verma b Gunjesh Kumar', r: 23, b: 12, f4: 1, s6: 2 },
        { pid: 'dcpl26-pl-akash-13', dismissal: 'c Pawan Paji b Mukesh Meena', r: 11, b: 11, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-09', dismissal: 'c Krishna Kumar b Mukesh Meena', r: 0, b: 4, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-akash-06', dismissal: 'b Pankaj', r: 5, b: 5, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-08', dismissal: 'c Pawan Paji b Pankaj', r: 5, b: 11, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-akash-03', dismissal: 'not out', r: 21, b: 9, f4: 2, s6: 1, notOut: true },
        { pid: 'dcpl26-pl-akash-05', dismissal: 'not out', r: 3, b: 4, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-star-11', o: '3', m: 0, r: 21, w: 0, dots: 10, f4: 3, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-star-12', o: '3', m: 0, r: 24, w: 1, dots: 8, f4: 1, s6: 1, wd: 2, nb: 1 },
        { pid: 'dcpl26-pl-star-03', o: '3', m: 0, r: 21, w: 2, dots: 11, f4: 2, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-star-09', o: '3', m: 0, r: 32, w: 1, dots: 5, f4: 3, s6: 1, wd: 5, nb: 0 },
        { pid: 'dcpl26-pl-star-08', o: '3', m: 0, r: 38, w: 2, dots: 5, f4: 5, s6: 1, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 36, ov: '3.4', batter: 'Dipu Ray' },
        { w: 2, score: 72, ov: '7.0', batter: 'Pukar Kr' },
        { w: 3, score: 91, ov: '8.0', batter: 'UK 07' },
        { w: 4, score: 93, ov: '8.5', batter: 'Ranjan Kumar' },
        { w: 5, score: 101, ov: '10.2', batter: 'Srikanth Yadav' },
        { w: 6, score: 108, ov: '12.0', batter: 'Sachin Dev Pandey' },
        { w: 7, score: 112, ov: '13.1', batter: 'Surajit Bhakat' },
      ],
      didNotBatIds: ['dcpl26-pl-akash-01', 'dcpl26-pl-akash-04'],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.star,
      teamName: TEAM_NAME.star,
      captainName: 'Prashant P S',
      runs: 138,
      wickets: 9,
      overs: '14.3',
      extras: { wd: 12, nb: 1 },
      batters: [
        { pid: 'dcpl26-pl-star-11', dismissal: 'c Suman Kumar Cep10 b Surajit Bhakat', r: 22, b: 14, f4: 3, s6: 1 },
        { pid: 'dcpl26-pl-star-01', dismissal: 'c Pukar Kr b Sachin Dev Pandey', r: 3, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-03', dismissal: 'c Sachin Dev Pandey b Prashant Borkar', r: 29, b: 17, f4: 4, s6: 2 },
        { pid: 'dcpl26-pl-star-04', dismissal: 'c Surajit Bhakat b UK 07', r: 17, b: 18, f4: 1, s6: 1 },
        { pid: 'dcpl26-pl-star-13', dismissal: 'c&b Srikanth Yadav', r: 8, b: 4, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-star-10', dismissal: 'b Sachin Dev Pandey', r: 19, b: 6, f4: 3, s6: 1 },
        { pid: 'dcpl26-pl-star-12', dismissal: 'c †Dipu Ray b Surajit Bhakat', r: 5, b: 8, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-star-05', dismissal: 'run out Srikanth Yadav / †Dipu Ray', r: 12, b: 10, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-star-14', dismissal: 'c UK 07 b Srikanth Yadav', r: 6, b: 4, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-star-15', dismissal: 'not out', r: 0, b: 1, f4: 0, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-star-09', dismissal: 'not out', r: 4, b: 1, f4: 1, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-akash-12', o: '3', m: 0, r: 17, w: 1, dots: 11, f4: 2, s6: 0, wd: 1, nb: 1 },
        { pid: 'dcpl26-pl-akash-13', o: '3', m: 0, r: 30, w: 2, dots: 9, f4: 5, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-08', o: '3', m: 0, r: 36, w: 2, dots: 8, f4: 3, s6: 2, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-akash-06', o: '3', m: 0, r: 12, w: 2, dots: 14, f4: 2, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-akash-04', o: '1', m: 0, r: 15, w: 1, dots: 2, f4: 2, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-11', o: '1.3', m: 0, r: 28, w: 0, dots: 0, f4: 4, s6: 1, wd: 2, nb: 0 },
      ],
      fow: [
        { w: 1, score: 5, ov: '1.1', batter: 'Prashant P S' },
        { w: 2, score: 37, ov: '4.0', batter: 'Nanak Kumar' },
        { w: 3, score: 76, ov: '7.3', batter: 'Mukesh Meena' },
        { w: 4, score: 86, ov: '9.0', batter: 'Kannan S' },
        { w: 5, score: 104, ov: '10.1', batter: 'Commander Saibaba' },
        { w: 6, score: 112, ov: '11.2', batter: 'Pawan Paji' },
        { w: 7, score: 121, ov: '12.5', batter: 'Rahul Kumar' },
        { w: 8, score: 128, ov: '13.5', batter: 'Naresh Thandra' },
        { w: 9, score: 134, ov: '14.2', batter: 'Krishna Kumar' },
      ],
      didNotBatIds: ['dcpl26-pl-star-08'],
    },
  },

  // ── Match 9: Scorecard_29047385 — 2026-12-19 — RUDRAM vs VISHNU ──
  {
    matchId: 'dcpl26-m09',
    tossWinnerId: TEAM_ID.vishnu,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.vishnu,
    resultText: 'VISHNU won by 5 wickets',
    playingXIByTeam: {
      [TEAM_ID.vishnu]: [
        'dcpl26-pl-vishnu-06', 'dcpl26-pl-vishnu-14', 'dcpl26-pl-vishnu-07', 'dcpl26-pl-vishnu-05',
        'dcpl26-pl-vishnu-08', 'dcpl26-pl-vishnu-10', 'dcpl26-pl-vishnu-04', 'dcpl26-pl-vishnu-11',
        'dcpl26-pl-vishnu-01', 'dcpl26-pl-vishnu-15', 'dcpl26-pl-vishnu-09',
      ],
      [TEAM_ID.rudram]: [
        'dcpl26-pl-rudram-10', 'dcpl26-pl-rudram-11', 'dcpl26-pl-rudram-05', 'dcpl26-pl-rudram-09',
        'dcpl26-pl-rudram-06', 'dcpl26-pl-rudram-08', 'dcpl26-pl-rudram-15', 'dcpl26-pl-rudram-14',
        'dcpl26-pl-rudram-13', 'dcpl26-pl-rudram-02', 'dcpl26-pl-rudram-03',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.rudram,
      teamName: TEAM_NAME.rudram,
      captainName: 'Kamaliya Drdl Mt',
      runs: 136,
      wickets: 7,
      overs: '15.0',
      extras: { wd: 6 },
      batters: [
        { pid: 'dcpl26-pl-rudram-02', dismissal: 'c&b Ganesh Vasantala', r: 33, b: 21, f4: 4, s6: 2 },
        { pid: 'dcpl26-pl-rudram-09', dismissal: 'c †Vardhanam Sir b Kalyan Das', r: 22, b: 25, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-rudram-05', dismissal: 'c&b Pankaj Gairola', r: 30, b: 15, f4: 2, s6: 3 },
        { pid: 'dcpl26-pl-rudram-15', dismissal: 'b Pankaj Gairola', r: 10, b: 8, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-rudram-03', dismissal: 'b Naveen Namdeo', r: 9, b: 6, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-rudram-11', dismissal: 'c Vardhanam Sir b Ganesh Vasantala', r: 12, b: 11, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-rudram-10', dismissal: 'not out', r: 8, b: 2, f4: 0, s6: 1, notOut: true },
        { pid: 'dcpl26-pl-rudram-06', dismissal: 'c †Vardhanam Sir b Ganesh Vasantala', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-rudram-08', dismissal: 'not out', r: 6, b: 1, f4: 0, s6: 1, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-vishnu-05', o: '3', m: 0, r: 35, w: 1, dots: 8, f4: 4, s6: 2, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-06', o: '3', m: 0, r: 14, w: 3, dots: 12, f4: 0, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-11', o: '1', m: 0, r: 12, w: 0, dots: 3, f4: 1, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-10', o: '1', m: 0, r: 21, w: 0, dots: 1, f4: 2, s6: 2, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-08', o: '3', m: 0, r: 17, w: 2, dots: 11, f4: 0, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-09', o: '3', m: 0, r: 28, w: 0, dots: 4, f4: 4, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-07', o: '1', m: 0, r: 9, w: 1, dots: 3, f4: 0, s6: 1, wd: 0, nb: 0 },
      ],
      fow: [
        { w: 1, score: 38, ov: '5.0', batter: 'Mrinal' },
        { w: 2, score: 80, ov: '8.3', batter: 'Janjir Dabhi' },
        { w: 3, score: 100, ov: '11.0', batter: 'Mantosh' },
        { w: 4, score: 100, ov: '11.3', batter: 'Sub Abhijit Bhowmick' },
        { w: 5, score: 120, ov: '13.4', batter: 'Vittal Dongri' },
        { w: 6, score: 130, ov: '14.4', batter: 'B Pydi Raju' },
        { w: 7, score: 130, ov: '14.5', batter: 'Rajnish Kumar Upadhyay' },
      ],
      didNotBatIds: ['dcpl26-pl-rudram-14', 'dcpl26-pl-rudram-13'],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.vishnu,
      teamName: TEAM_NAME.vishnu,
      captainName: 'M Rakesh Drdl',
      runs: 139,
      wickets: 5,
      overs: '14.5',
      extras: { wd: 3, b: 1 },
      batters: [
        { pid: 'dcpl26-pl-vishnu-07', dismissal: 'run out Mantosh', r: 46, b: 25, f4: 8, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-08', dismissal: 'c †Mantosh b Gautam Kumar Das', r: 27, b: 22, f4: 2, s6: 1 },
        { pid: 'dcpl26-pl-vishnu-09', dismissal: 'c Janjir Dabhi b B Pydi Raju', r: 20, b: 20, f4: 2, s6: 1 },
        { pid: 'dcpl26-pl-vishnu-01', dismissal: 'not out', r: 40, b: 15, f4: 4, s6: 3, notOut: true },
        { pid: 'dcpl26-pl-vishnu-06', dismissal: 'c Vittal Dongri b B Pydi Raju', r: 0, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-10', dismissal: 'c Gautam Kumar Das b Vittal Dongri', r: 1, b: 4, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-11', dismissal: 'not out', r: 1, b: 1, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-rudram-10', o: '3', m: 0, r: 34, w: 0, dots: 5, f4: 5, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-06', o: '2', m: 0, r: 26, w: 0, dots: 2, f4: 2, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-rudram-11', o: '3', m: 0, r: 30, w: 2, dots: 7, f4: 4, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-rudram-05', o: '3', m: 0, r: 14, w: 0, dots: 10, f4: 2, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-13', o: '3', m: 0, r: 23, w: 1, dots: 6, f4: 2, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-03', o: '0.5', m: 0, r: 11, w: 1, dots: 2, f4: 1, s6: 1, wd: 0, nb: 0 },
      ],
      fow: [
        { w: 1, score: 72, ov: '6.3', batter: 'Kalyan Das' },
        { w: 2, score: 78, ov: '8.1', batter: 'Pankaj Gairola' },
        { w: 3, score: 127, ov: '13.2', batter: 'Preetam' },
        { w: 4, score: 127, ov: '13.4', batter: 'Ganesh Vasantala' },
        { w: 5, score: 128, ov: '14.2', batter: 'Sandeep Drdl' },
      ],
      didNotBatIds: ['dcpl26-pl-vishnu-05', 'dcpl26-pl-vishnu-04', 'dcpl26-pl-vishnu-14', 'dcpl26-pl-vishnu-15'],
    },
  },

  // ── Match 10: Scorecard_29071330 — 2026-12-20 — RUDRAM vs AKASH ──
  {
    matchId: 'dcpl26-m10',
    tossWinnerId: TEAM_ID.akash,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.akash,
    resultText: 'AKASH won by 6 wickets',
    scorerName: 'Vinay Bihari',
    playingXIByTeam: {
      [TEAM_ID.akash]: [
        'dcpl26-pl-akash-01', 'dcpl26-pl-akash-02', 'dcpl26-pl-akash-04', 'dcpl26-pl-akash-11',
        'dcpl26-pl-akash-13', 'dcpl26-pl-akash-06', 'dcpl26-pl-akash-12', 'dcpl26-pl-akash-07',
        'dcpl26-pl-akash-05', 'dcpl26-pl-akash-08', 'dcpl26-pl-akash-10',
      ],
      [TEAM_ID.rudram]: [
        'dcpl26-pl-rudram-10', 'dcpl26-pl-rudram-11', 'dcpl26-pl-rudram-05', 'dcpl26-pl-rudram-09',
        'dcpl26-pl-rudram-06', 'dcpl26-pl-rudram-08', 'dcpl26-pl-rudram-15', 'dcpl26-pl-rudram-14',
        'dcpl26-pl-rudram-13', 'dcpl26-pl-rudram-02', 'dcpl26-pl-rudram-03',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.rudram,
      teamName: TEAM_NAME.rudram,
      captainName: 'Kamaliya Drdl Mt',
      runs: 86,
      wickets: 10,
      overs: '14.5',
      extras: { wd: 3, b: 5 },
      batters: [
        { pid: 'dcpl26-pl-rudram-02', dismissal: 'c Suman Kumar Cep10 b Surajit Bhakat', r: 14, b: 21, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-rudram-03', dismissal: 'c Srikanth Yadav b UK 07', r: 12, b: 10, f4: 3, s6: 0 },
        { pid: 'dcpl26-pl-rudram-15', dismissal: 'c Pukar Kr b Sachin Dev Pandey', r: 4, b: 5, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-rudram-05', dismissal: 'c Jai Prakash b Srikanth Yadav', r: 12, b: 10, f4: 1, s6: 1 },
        { pid: 'dcpl26-pl-rudram-10', dismissal: 'b Srikanth Yadav', r: 8, b: 11, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-rudram-08', dismissal: 'c Srikanth Yadav b Dipu Ray', r: 11, b: 8, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-rudram-11', dismissal: 'c&b Dipu Ray', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-rudram-09', dismissal: 'not out', r: 12, b: 10, f4: 1, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-rudram-06', dismissal: 'c Jai Prakash b Dipu Ray', r: 4, b: 8, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-rudram-13', dismissal: 'run out Sachin Dev Pandey / Dipu Ray', r: 1, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-rudram-14', dismissal: 'retired out', r: 0, b: 0, f4: 0, s6: 0 },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-akash-12', o: '3', m: 0, r: 19, w: 1, dots: 10, f4: 3, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-akash-13', o: '2.5', m: 1, r: 12, w: 1, dots: 12, f4: 2, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-06', o: '3', m: 0, r: 11, w: 2, dots: 11, f4: 1, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-08', o: '3', m: 0, r: 27, w: 1, dots: 6, f4: 3, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-akash-02', o: '3', m: 0, r: 12, w: 3, dots: 10, f4: 1, s6: 0, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 14, ov: '2.5', batter: 'Vittal Dongri' },
        { w: 2, score: 19, ov: '3.5', batter: 'Sub Abhijit Bhowmick' },
        { w: 3, score: 40, ov: '7.0', batter: 'Janjir Dabhi' },
        { w: 4, score: 48, ov: '8.0', batter: 'Mrinal' },
        { w: 5, score: 68, ov: '10.4', batter: 'Sadanand Navy' },
        { w: 6, score: 68, ov: '10.5', batter: 'B Pydi Raju' },
        { w: 7, score: 70, ov: '11.3', batter: 'Kamaliya Drdl Mt' },
        { w: 8, score: 77, ov: '13.1', batter: 'Rajnish Kumar Upadhyay' },
        { w: 9, score: 86, ov: '14.5', batter: 'Gautam Kumar Das' },
        { w: 10, score: 86, ov: '14.5', batter: 'Venkatesh Yadav' },
      ],
      didNotBatIds: [],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.akash,
      teamName: TEAM_NAME.akash,
      captainName: 'Dileep Kumar',
      runs: 88,
      wickets: 4,
      overs: '9.4',
      extras: { wd: 6, nb: 1 },
      batters: [
        { pid: 'dcpl26-pl-akash-02', dismissal: 'c B Pydi Raju b Gautam Kumar Das', r: 8, b: 5, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-11', dismissal: 'c Mantosh b B Pydi Raju', r: 30, b: 26, f4: 4, s6: 1 },
        { pid: 'dcpl26-pl-akash-12', dismissal: 'b Janjir Dabhi', r: 4, b: 5, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-akash-10', dismissal: 'c †Mrinal b Janjir Dabhi', r: 18, b: 14, f4: 3, s6: 0 },
        { pid: 'dcpl26-pl-akash-13', dismissal: 'not out', r: 21, b: 9, f4: 1, s6: 2, notOut: true },
        { pid: 'dcpl26-pl-akash-06', dismissal: 'not out', r: 0, b: 0, f4: 0, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-rudram-03', o: '1', m: 0, r: 14, w: 0, dots: 1, f4: 3, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-05', o: '3', m: 0, r: 12, w: 2, dots: 12, f4: 0, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-rudram-13', o: '2', m: 0, r: 15, w: 1, dots: 5, f4: 2, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-rudram-11', o: '2', m: 0, r: 16, w: 1, dots: 8, f4: 2, s6: 0, wd: 2, nb: 1 },
        { pid: 'dcpl26-pl-rudram-10', o: '1', m: 0, r: 13, w: 0, dots: 2, f4: 2, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-rudram-06', o: '0.4', m: 0, r: 18, w: 0, dots: 0, f4: 1, s6: 2, wd: 0, nb: 0 },
      ],
      fow: [
        { w: 1, score: 27, ov: '2.4', batter: 'Dipu Ray' },
        { w: 2, score: 33, ov: '4.3', batter: 'UK 07' },
        { w: 3, score: 53, ov: '7.1', batter: 'Pukar Kr' },
        { w: 4, score: 70, ov: '9.0', batter: 'Jai Prakash' },
      ],
      didNotBatIds: ['dcpl26-pl-akash-01', 'dcpl26-pl-akash-07', 'dcpl26-pl-akash-08', 'dcpl26-pl-akash-05', 'dcpl26-pl-akash-04'],
    },
  },

  // ── Match 11: Scorecard_29082945 — 2026-12-20 — KUSHA vs STAR ──
  {
    matchId: 'dcpl26-m11',
    tossWinnerId: TEAM_ID.star,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.star,
    resultText: 'STAR won by 6 wickets',
    scorerName: 'Vinay Bihari',
    playingXIByTeam: {
      [TEAM_ID.star]: [
        'dcpl26-pl-star-01', 'dcpl26-pl-star-04', 'dcpl26-pl-star-09', 'dcpl26-pl-star-13',
        'dcpl26-pl-star-05', 'dcpl26-pl-star-03', 'dcpl26-pl-star-11', 'dcpl26-pl-star-08',
        'dcpl26-pl-star-10', 'dcpl26-pl-star-12', 'dcpl26-pl-star-15', 'dcpl26-pl-star-14',
      ],
      [TEAM_ID.kusha]: [
        'dcpl26-pl-kusha-01', 'dcpl26-pl-kusha-07', 'dcpl26-pl-kusha-08', 'dcpl26-pl-kusha-10',
        'dcpl26-pl-kusha-11', 'dcpl26-pl-kusha-09', 'dcpl26-pl-kusha-12', 'dcpl26-pl-kusha-05',
        'dcpl26-pl-kusha-14', 'dcpl26-pl-kusha-13', 'dcpl26-pl-kusha-02',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.kusha,
      teamName: TEAM_NAME.kusha,
      captainName: 'Manjeet Yadav',
      runs: 103,
      wickets: 9,
      overs: '15.0',
      extras: { wd: 8, nb: 1 },
      batters: [
        { pid: 'dcpl26-pl-kusha-07', dismissal: 'b Rahul Kumar', r: 11, b: 8, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-kusha-14', dismissal: 'not out', r: 32, b: 33, f4: 2, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-kusha-10', dismissal: 'c Pawan Paji b Rahul Kumar', r: 1, b: 4, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-09', dismissal: 'c †Krishna Kumar b Pankaj', r: 12, b: 9, f4: 0, s6: 1 },
        { pid: 'dcpl26-pl-kusha-05', dismissal: 'c Mukesh Meena b Gunjesh Kumar', r: 6, b: 13, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-11', dismissal: 'run out Rahul Kumar / †Krishna Kumar', r: 23, b: 10, f4: 0, s6: 3 },
        { pid: 'dcpl26-pl-kusha-02', dismissal: 'c †Krishna Kumar b Mukesh Meena', r: 0, b: 3, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-01', dismissal: 'b Nanak Kumar', r: 2, b: 4, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-12', dismissal: 'c †Krishna Kumar b Pankaj', r: 1, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-13', dismissal: 'st †Krishna Kumar b Pankaj', r: 2, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-kusha-08', dismissal: 'not out', r: 4, b: 3, f4: 1, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-star-11', o: '3', m: 0, r: 18, w: 1, dots: 6, f4: 1, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-star-12', o: '3', m: 0, r: 24, w: 2, dots: 7, f4: 1, s6: 1, wd: 3, nb: 0 },
        { pid: 'dcpl26-pl-star-03', o: '3', m: 0, r: 12, w: 1, dots: 10, f4: 1, s6: 0, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-star-09', o: '3', m: 0, r: 14, w: 1, dots: 8, f4: 0, s6: 0, wd: 2, nb: 1 },
        { pid: 'dcpl26-pl-star-08', o: '3', m: 0, r: 35, w: 3, dots: 7, f4: 2, s6: 3, wd: 2, nb: 0 },
      ],
      fow: [
        { w: 1, score: 17, ov: '2.0', batter: 'Amit Singh' },
        { w: 2, score: 23, ov: '3.1', batter: 'Rahul Kumar' },
        { w: 3, score: 47, ov: '5.5', batter: 'Sujit Kumar Reddy' },
        { w: 4, score: 58, ov: '9.1', batter: 'Deepak Sheokand' },
        { w: 5, score: 90, ov: '12.0', batter: 'Sateesh Patel' },
        { w: 6, score: 90, ov: '12.3', batter: 'Vaibhav' },
        { w: 7, score: 95, ov: '13.5', batter: 'Manjeet Yadav' },
        { w: 8, score: 96, ov: '14.1', batter: 'Ashutosh Himanshu' },
        { w: 9, score: 99, ov: '14.3', batter: 'Shubham Kumar' },
      ],
      didNotBatIds: [],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.star,
      teamName: TEAM_NAME.star,
      captainName: 'Prashant P S',
      runs: 107,
      wickets: 4,
      overs: '10.5',
      extras: { wd: 8 },
      batters: [
        { pid: 'dcpl26-pl-star-11', dismissal: 'c&b Kamlesh Kumar', r: 5, b: 4, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-star-13', dismissal: 'not out', r: 45, b: 26, f4: 2, s6: 4, notOut: true },
        { pid: 'dcpl26-pl-star-01', dismissal: 'c Rahul Kumar b Manjeet Yadav', r: 3, b: 7, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-star-14', dismissal: 'c †Rajkumar b Kamlesh Kumar', r: 12, b: 14, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-star-03', dismissal: 'c †Rajkumar b Deepak Sheokand', r: 20, b: 8, f4: 2, s6: 2 },
        { pid: 'dcpl26-pl-star-10', dismissal: 'not out', r: 14, b: 6, f4: 3, s6: 0, notOut: true },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-kusha-08', o: '3', m: 0, r: 28, w: 2, dots: 10, f4: 3, s6: 1, wd: 5, nb: 0 },
        { pid: 'dcpl26-pl-kusha-12', o: '1', m: 0, r: 12, w: 0, dots: 3, f4: 1, s6: 1, wd: 0, nb: 0 },
        { pid: 'dcpl26-pl-kusha-01', o: '3', m: 0, r: 21, w: 1, dots: 10, f4: 0, s6: 2, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-kusha-09', o: '1.5', m: 0, r: 29, w: 0, dots: 2, f4: 3, s6: 2, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-kusha-05', o: '2', m: 0, r: 17, w: 1, dots: 4, f4: 3, s6: 0, wd: 0, nb: 0 },
      ],
      fow: [
        { w: 1, score: 8, ov: '1.0', batter: 'Nanak Kumar' },
        { w: 2, score: 25, ov: '3.1', batter: 'Prashant P S' },
        { w: 3, score: 54, ov: '7.1', batter: 'Naresh Thandra' },
        { w: 4, score: 87, ov: '9.2', batter: 'Mukesh Meena' },
      ],
      didNotBatIds: ['dcpl26-pl-star-12', 'dcpl26-pl-star-05', 'dcpl26-pl-star-15', 'dcpl26-pl-star-09', 'dcpl26-pl-star-08', 'dcpl26-pl-star-04'],
    },
  },

  // ── Match 12: Scorecard_29093034 — 2026-12-20 — ASTRA vs VISHNU ──
  {
    matchId: 'dcpl26-m12',
    tossWinnerId: TEAM_ID.vishnu,
    tossDecision: 'bowl',
    winnerTeamId: TEAM_ID.astra,
    resultText: 'ASTRA won by 119 runs',
    playingXIByTeam: {
      [TEAM_ID.astra]: [
        'dcpl26-pl-astra-04', 'dcpl26-pl-astra-07', 'dcpl26-pl-astra-11', 'dcpl26-pl-astra-12',
        'dcpl26-pl-astra-13', 'dcpl26-pl-astra-06', 'dcpl26-pl-astra-02', 'dcpl26-pl-astra-09',
        'dcpl26-pl-astra-08', 'dcpl26-pl-astra-15', 'dcpl26-pl-astra-03',
      ],
      [TEAM_ID.vishnu]: [
        'dcpl26-pl-vishnu-06', 'dcpl26-pl-vishnu-14', 'dcpl26-pl-vishnu-07', 'dcpl26-pl-vishnu-05',
        'dcpl26-pl-vishnu-08', 'dcpl26-pl-vishnu-10', 'dcpl26-pl-vishnu-04', 'dcpl26-pl-vishnu-11',
        'dcpl26-pl-vishnu-01', 'dcpl26-pl-vishnu-15', 'dcpl26-pl-vishnu-09',
      ],
    },
    innings1: {
      innings: 1,
      teamId: TEAM_ID.astra,
      teamName: TEAM_NAME.astra,
      captainName: 'Amaresh',
      runs: 178,
      wickets: 8,
      overs: '15.0',
      extras: { wd: 14, b: 4 },
      batters: [
        { pid: 'dcpl26-pl-astra-04', dismissal: 'c †Vardhanam Sir b Naveen Namdeo', r: 10, b: 8, f4: 2, s6: 0 },
        { pid: 'dcpl26-pl-astra-13', dismissal: 'run out Ganesh Vasantala / †Vardhanam Sir', r: 0, b: 0, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-06', dismissal: 'c †Vardhanam Sir b Kalyan Das', r: 23, b: 19, f4: 4, s6: 0 },
        { pid: 'dcpl26-pl-astra-07', dismissal: 'not out', r: 83, b: 43, f4: 14, s6: 1, notOut: true },
        { pid: 'dcpl26-pl-astra-11', dismissal: 'c †Vardhanam Sir b Naveen Namdeo', r: 38, b: 13, f4: 4, s6: 3 },
        { pid: 'dcpl26-pl-astra-02', dismissal: 'c Sandeep Drdl b M Rakesh Drdl', r: 1, b: 2, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-09', dismissal: 'b M Rakesh Drdl', r: 5, b: 3, f4: 1, s6: 0 },
        { pid: 'dcpl26-pl-astra-08', dismissal: 'b M Rakesh Drdl', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-astra-12', dismissal: 'c Naveen Namdeo b M Rakesh Drdl', r: 0, b: 1, f4: 0, s6: 0 },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-vishnu-05', o: '3', m: 0, r: 22, w: 2, dots: 11, f4: 3, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-06', o: '3', m: 0, r: 47, w: 0, dots: 5, f4: 7, s6: 1, wd: 7, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-09', o: '2', m: 0, r: 20, w: 0, dots: 2, f4: 3, s6: 0, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-08', o: '3', m: 0, r: 35, w: 0, dots: 4, f4: 6, s6: 0, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-07', o: '1', m: 0, r: 17, w: 1, dots: 2, f4: 2, s6: 1, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-vishnu-01', o: '3', m: 0, r: 33, w: 4, dots: 6, f4: 4, s6: 1, wd: 1, nb: 0 },
      ],
      fow: [
        { w: 1, score: 1, ov: '0.1', batter: 'Brijesh Kumar (Mirzapur)' },
        { w: 2, score: 18, ov: '2.3', batter: 'Amaresh' },
        { w: 3, score: 62, ov: '7.1', batter: 'Deepraj' },
        { w: 4, score: 131, ov: '11.0', batter: 'Baraiya Ajaykumar' },
        { w: 5, score: 147, ov: '12.1', batter: 'Kamlesh Sahu' },
        { w: 6, score: 153, ov: '12.5', batter: 'Rakesh Drdl' },
        { w: 7, score: 153, ov: '13.0', batter: 'Trilok Swarnkar' },
        { w: 8, score: 178, ov: '15.0', batter: 'Bhushan' },
      ],
      didNotBatIds: ['dcpl26-pl-astra-15', 'dcpl26-pl-astra-03'],
    },
    innings2: {
      innings: 2,
      teamId: TEAM_ID.vishnu,
      teamName: TEAM_NAME.vishnu,
      captainName: 'M Rakesh Drdl',
      runs: 59,
      wickets: 10,
      overs: '10.5',
      extras: { nb: 1, wd: 7 },
      batters: [
        { pid: 'dcpl26-pl-vishnu-07', dismissal: 'b Amaresh', r: 2, b: 5, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-08', dismissal: 'c Santanu Bera b Kamlesh Sahu', r: 3, b: 8, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-10', dismissal: 'c Amaresh b Baraiya Ajaykumar', r: 17, b: 8, f4: 1, s6: 2 },
        { pid: 'dcpl26-pl-vishnu-01', dismissal: 'c Amaresh b Arunish', r: 15, b: 11, f4: 0, s6: 2 },
        { pid: 'dcpl26-pl-vishnu-06', dismissal: 'c †Bhushan b Arunish', r: 4, b: 8, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-05', dismissal: 'run out Baraiya Ajaykumar', r: 8, b: 11, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-04', dismissal: 'run out Kamlesh Sahu / Arunish', r: 1, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-09', dismissal: 'b Baraiya Ajaykumar', r: 1, b: 8, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-11', dismissal: 'not out', r: 0, b: 5, f4: 0, s6: 0, notOut: true },
        { pid: 'dcpl26-pl-vishnu-15', dismissal: 'run out Trilok Swarnkar / †Bhushan', r: 0, b: 1, f4: 0, s6: 0 },
        { pid: 'dcpl26-pl-vishnu-14', dismissal: 'retired out', r: 0, b: 0, f4: 0, s6: 0 },
      ],
      bowlers: [
        { pid: 'dcpl26-pl-astra-02', o: '2', m: 0, r: 8, w: 1, dots: 7, f4: 0, s6: 0, wd: 3, nb: 0 },
        { pid: 'dcpl26-pl-astra-04', o: '2', m: 0, r: 22, w: 1, dots: 6, f4: 0, s6: 3, wd: 1, nb: 0 },
        { pid: 'dcpl26-pl-astra-11', o: '3', m: 0, r: 14, w: 2, dots: 10, f4: 1, s6: 0, wd: 1, nb: 1 },
        { pid: 'dcpl26-pl-astra-07', o: '2', m: 0, r: 12, w: 2, dots: 7, f4: 0, s6: 1, wd: 2, nb: 0 },
        { pid: 'dcpl26-pl-astra-06', o: '1.5', m: 0, r: 3, w: 0, dots: 8, f4: 0, s6: 0, wd: 0, nb: 0 },
      ],
      fow: [
        { w: 1, score: 3, ov: '1.1', batter: 'Kalyan Das' },
        { w: 2, score: 23, ov: '3.0', batter: 'Sandeep Drdl' },
        { w: 3, score: 23, ov: '3.2', batter: 'Pankaj Gairola' },
        { w: 4, score: 33, ov: '5.2', batter: 'Ganesh Vasantala' },
        { w: 5, score: 52, ov: '7.2', batter: 'M Rakesh Drdl' },
        { w: 6, score: 53, ov: '7.4', batter: 'Vardhanam Sir' },
        { w: 7, score: 59, ov: '9.4', batter: 'Naveen Namdeo' },
        { w: 8, score: 59, ov: '9.5', batter: 'Preetam' },
        { w: 9, score: 59, ov: '10.5', batter: 'M Ganesh Kumar' },
        { w: 10, score: 59, ov: '10.5', batter: 'Gaurav Sc B Chess' },
      ],
      didNotBatIds: [],
    },
  },
];

function buildInningsCard(raw: RawInnings): OfficialInningsCard {
  const legalBalls = oversToBalls(raw.overs);
  const wides = raw.extras.wd || 0;
  const noBalls = raw.extras.nb || 0;
  const byes = raw.extras.b || 0;
  const legByes = raw.extras.lb || 0;
  const penalties = raw.extras.p || 0;
  const totalExtras = wides + noBalls + byes + legByes + penalties;

  const batters: OfficialBatterRow[] = raw.batters.map((bt) => {
    const isOut = !bt.notOut && !bt.retiredHurt;
    return {
      name: PLAYER_NAME_BY_ID.get(bt.pid) || bt.pid,
      dismissal: bt.dismissal,
      isOut,
      isRetiredHurt: Boolean(bt.retiredHurt),
      runs: bt.r,
      balls: bt.b,
      fours: bt.f4,
      sixes: bt.s6,
      strikeRate: bt.b > 0 ? Number(((bt.r / bt.b) * 100).toFixed(2)) : 0,
    };
  });

  const bowlers: OfficialBowlerRow[] = raw.bowlers.map((bw) => {
    const balls = oversToBalls(bw.o);
    const oversDecimal = balls / 6;
    return {
      name: PLAYER_NAME_BY_ID.get(bw.pid) || bw.pid,
      overs: bw.o,
      balls,
      maidens: bw.m,
      runs: bw.r,
      wickets: bw.w,
      dots: bw.dots,
      fours: bw.f4,
      sixes: bw.s6,
      wides: bw.wd,
      noBalls: bw.nb,
      economy: oversDecimal > 0 ? Number((bw.r / oversDecimal).toFixed(2)) : 0,
      average: bw.w > 0 ? Number((bw.r / bw.w).toFixed(2)) : null,
      bowlingStrikeRate: bw.w > 0 ? Number((balls / bw.w).toFixed(2)) : null,
    };
  });

  const fallOfWickets: OfficialFoWRow[] = raw.fow.map((f) => ({
    wicketNumber: f.w,
    score: f.score,
    overLabel: `${f.ov} ov`,
    batterName: f.batter,
  }));

  return {
    innings: raw.innings,
    teamId: raw.teamId,
    teamName: raw.teamName,
    captainName: raw.captainName,
    runs: raw.runs,
    wickets: raw.wickets,
    legalBalls,
    oversFormatted: raw.overs,
    runRate: legalBalls > 0 ? Number(((raw.runs * 6) / legalBalls).toFixed(2)) : 0,
    extras: {
      total: totalExtras,
      wides,
      noBalls,
      byes,
      legByes,
      penalties,
    },
    batters,
    bowlers,
    fallOfWickets,
    didNotBat: raw.didNotBatIds.map((pid) => PLAYER_NAME_BY_ID.get(pid) || pid),
  };
}

export function computeOfficialPotm(seed: CompletedDcplMatchSeed): string {
  const scores = new Map<string, number>();
  const add = (pid: string, pts: number) => scores.set(pid, (scores.get(pid) || 0) + pts);

  const tallyInnings = (inn: RawInnings, isWinningTeam: boolean) => {
    const winMult = isWinningTeam ? 1.15 : 1.0;
    for (const bt of inn.batters) {
      let p = bt.r * 1.0 + bt.f4 * 1 + bt.s6 * 2;
      if (bt.r >= 50) p += 12;
      if (bt.r >= 30) p += 6;
      if (bt.b >= 10 && (bt.r / bt.b) * 100 >= 150) p += 6;
      add(bt.pid, p * winMult);
    }
    const oppMult = !isWinningTeam ? 1.15 : 1.0;
    for (const bw of inn.bowlers) {
      const balls = oversToBalls(bw.o);
      const econ = balls > 0 ? (bw.r * 6) / balls : 99;
      let p = bw.w * 25 + bw.m * 8;
      if (bw.w >= 3) p += 10;
      if (bw.w >= 4) p += 8;
      if (balls >= 12 && econ <= 5.5) p += 10;
      else if (balls >= 12 && econ <= 7) p += 5;
      add(bw.pid, p * oppMult);
    }
  };

  tallyInnings(seed.innings1, seed.innings1.teamId === seed.winnerTeamId);
  tallyInnings(seed.innings2, seed.innings2.teamId === seed.winnerTeamId);

  let bestPid = '';
  let bestScore = -1;
  for (const [pid, pts] of scores.entries()) {
    if (pts > bestScore) {
      bestScore = pts;
      bestPid = pid;
    }
  }
  return PLAYER_NAME_BY_ID.get(bestPid) || '';
}

export function buildOfficialScorecard(seed: CompletedDcplMatchSeed): OfficialScorecard {
  return {
    source: 'Official Scorecard',
    innings1: buildInningsCard(seed.innings1),
    innings2: buildInningsCard(seed.innings2),
  };
}

export interface AggregatedPlayerCareer {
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

export function aggregateDcplPlayerCareers(): Map<string, AggregatedPlayerCareer> {
  const map = new Map<string, AggregatedPlayerCareer>();
  for (const p of DCPL_PLAYER_UPDATES) {
    map.set(p.id, {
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

  for (const m of DCPL_COMPLETED_MATCHES) {
    const participants = new Set<string>();
    Object.values(m.playingXIByTeam).forEach((ids) => ids.forEach((id) => participants.add(id)));
    [...m.innings1.batters, ...m.innings2.batters].forEach((b) => participants.add(b.pid));
    [...m.innings1.bowlers, ...m.innings2.bowlers].forEach((b) => participants.add(b.pid));

    participants.forEach((pid) => {
      const rec = map.get(pid);
      if (rec) rec.matches += 1;
    });

    for (const inn of [m.innings1, m.innings2]) {
      for (const bt of inn.batters) {
        const rec = map.get(bt.pid);
        if (!rec) continue;
        rec.inningsBatted += 1;
        if (bt.notOut || bt.retiredHurt) rec.notOuts += 1;
        rec.runs += bt.r;
        rec.ballsFaced += bt.b;
        rec.fours += bt.f4;
        rec.sixes += bt.s6;
        if (bt.r >= 100) rec.hundreds += 1;
        else if (bt.r >= 50) rec.fifties += 1;
        if (bt.r > rec.highestScore) rec.highestScore = bt.r;
      }

      for (const bw of inn.bowlers) {
        const rec = map.get(bw.pid);
        if (!rec) continue;
        rec.wickets += bw.w;
        rec.runsConceded += bw.r;
        rec.ballsBowled += oversToBalls(bw.o);
        const isBetter =
          bw.w > rec.bestBowlingWickets ||
          (bw.w === rec.bestBowlingWickets && bw.w > 0 && bw.r < rec.bestBowlingRuns) ||
          (rec.bestBowlingWickets === 0 && bw.w === 0 && bw.r < (rec.bestBowlingRuns || Infinity));
        if (isBetter) {
          rec.bestBowlingWickets = bw.w;
          rec.bestBowlingRuns = bw.r;
        }
      }
    }
  }

  return map;
}

export function buildMatchCompletionPayload(seed: CompletedDcplMatchSeed) {
  const officialScorecard = buildOfficialScorecard(seed);
  const i1 = officialScorecard.innings1;
  const i2 = officialScorecard.innings2;

  const summary = {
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
    innings1OversQuota: 15,
    innings1AllOut: i1.wickets >= 10,
    innings1BowlerWickets: i1.bowlers.reduce((sum, bw) => sum + (bw.wickets || 0), 0),
    innings2Runs: i2.runs,
    innings2Balls: i2.legalBalls,
    innings2Wickets: i2.wickets,
    innings2OversQuota: 15,
    innings2AllOut: i2.wickets >= 10,
    innings2BowlerWickets: i2.bowlers.reduce((sum, bw) => sum + (bw.wickets || 0), 0),
    innings1TeamId: i1.teamId,
    innings2TeamId: i2.teamId,
    isDlsRevised: false,
    hasSuperOver: false,
  };

  const activeNamesSet = new Set<string>();
  Object.values(seed.playingXIByTeam).forEach((ids) => {
    ids.forEach((id) => {
      const nm = PLAYER_NAME_BY_ID.get(id);
      if (nm) activeNamesSet.add(nm);
    });
  });

  const playingXIA = Object.values(seed.playingXIByTeam)[0]?.slice(0, 15) || [];
  const playingXIB = Object.values(seed.playingXIByTeam)[1]?.slice(0, 15) || [];

  return {
    status: 'completed' as const,
    city: DCPL_CITY,
    tossWinnerId: seed.tossWinnerId,
    tossDecision: seed.tossDecision,
    winnerTeamId: seed.winnerTeamId,
    resultText: seed.resultText.slice(0, 160),
    playerOfMatch: computeOfficialPotm(seed).slice(0, 80),
    ...(seed.scorerName ? { scorerName: seed.scorerName.slice(0, 64) } : {}),
    summary,
    officialScorecard,
    activePlayers: Array.from(activeNamesSet).slice(0, 30),
    playingXIA,
    playingXIB,
  };
}
