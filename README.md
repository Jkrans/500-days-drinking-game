# (500) Days — Movie Night Drinking Game

A single-page React app for playing a drinking game along with the movie:
10 "drink when…" rules with tap-to-tally counters, a running sip total, and
**Red Flag Court** (each player gets 3 flags; throwing one starts a 20-second
defense timer, and the loser drinks).

State is saved to the browser's `localStorage`, so counts and spent flags
survive a page refresh — no sign-in and no backend. It's per-browser and
per-device by design (great for one shared screen, or each person on their own
phone).

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Build

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build locally
```

## Deploy to Netlify

**Option A — Git (recommended):** push this folder to a GitHub repo, then in
Netlify choose "Add new site → Import from Git" and pick the repo. The included
`netlify.toml` already sets the build command (`npm run build`) and publish
directory (`dist`), so you can accept the defaults.

**Option B — drag and drop:** run `npm run build`, then drag the generated
`dist/` folder onto https://app.netlify.com/drop.

## Where things live

- `src/App.jsx` — the entire app (rules, tally, Red Flag Court, persistence).
- `src/main.jsx` — React entry point.
- `index.html` — HTML shell.

All styling is inline plus one injected `<style>` block at the bottom of
`App.jsx` (Google Fonts, animations, theming), so there are no separate CSS
files to manage.

## Reset saved data

Use the footer controls in the app ("Reset sip log" or "New night") to clear
state without touching browser settings.
