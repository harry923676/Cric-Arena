# Cric-Arena

[![Live App](https://img.shields.io/badge/Live_App-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://YOUR-VERCEL-APP.vercel.app)
[![Built with React + Vite](https://img.shields.io/badge/React_19-Vite_8-61DAFB?style=for-the-badge&logo=react&logoColor=0B1220)](https://vitejs.dev/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-10B981?style=for-the-badge)](#features)

> **Live Demo:** Replace `https://YOUR-VERCEL-APP.vercel.app` above and here after deploying to Vercel.

Live cricket scoring, official match scorecards, broadcast analytics, tournament management, and community platform built as a frosted-glass Progressive Web App backed by Firebase Firestore and Google Sign-In.

## Features

- **Live Ball-by-Ball Scoring & Cric-Arena Engine** — Full scoring rules for extras, wickets, strike rotation, overs, run rates, and automatic career stats updates.
- **Official Scorecard Archives** — Displays complete PDF-sourced batting, bowling, extras, fall of wickets, toss, scorer, and Player of the Match breakdowns alongside exact Cric-Arena career leaderboards and Net Run Rate (NRR) standings.
- **Broadcast Match Analytics** — Worm, Manhattan, run-rate, boundary, and dot-ball breakdowns (with clear fallback summaries for archived PDF scorecards).
- **Tournament & Team Management** — Fixtures, venue & duty schedules, points tables, and team rosters featuring **DCPL-2026 Season-4** (6 teams, 90 players, 15-over format at KV Ground, Hyderabad).
- **Global Spotlight Search (`Cmd+K` / `Ctrl+K`)** — Jump instantly to players, teams, matches, or tournaments.
- **Installable PWA & Dual Themes** — Works offline via service worker caching with *Midnight Aurora* (dark), *Sonoma Daylight* (light), and Low-End Mode support.
- **Firebase Auth & Security Rules** — Google Sign-In with owner-based permissions and administrator controls enforced by Firestore security rules.

## Local Development

```bash
npm install
npm run dev      # Starts Vite dev server at http://localhost:3000
npm run lint     # Runs TypeScript checks (tsc --noEmit)
npm run build    # Produces production bundle in dist/
npm run preview  # Previews dist/ locally
```

## Deploy to Vercel

This repository includes `vercel.json` preconfigured for Vite SPA routing and fresh PWA service worker cache headers.

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import your public **`cric-arena`** repository.
3. Keep the auto-detected settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy** and copy your live `https://<project>.vercel.app` URL.

## Add the Live Link to Your GitHub Repo Page

1. Open your GitHub repository page (`github.com/<your-username>/cric-arena`).
2. Click the gear icon next to **About** (top right of the repo page).
3. Paste your Vercel URL into **Website** and click **Save changes**.
4. *(Optional)* Replace `https://YOUR-VERCEL-APP.vercel.app` in this `README.md` with your live URL so the **Live App** badge opens your deployment directly.

## Enable Google Sign-In on Vercel (Required)

For Google Sign-In popup authentication to work on your deployed Vercel domain:

1. Open the [Firebase Console](https://console.firebase.google.com/) and select project **`united-thinker-7c43l`**.
2. Navigate to **Authentication → Settings → Authorized domains**.
3. Click **Add domain**, enter your Vercel hostname (e.g., `cric-arena.vercel.app`, without `https://`), and save.

> **Note:** `firebase-applet-config.json` contains public Firebase Web SDK identifiers intended for browser clients. Data access is protected server-side by `firestore.rules`.

## Reference Assets

Original DCPL-2026 schedule/squad images and CricHeroes scorecard PDFs are stored in `public/assets/aistudio/` for archive transparency (excluded from the Workbox offline precache so mobile startup stays lightweight).
