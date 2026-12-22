# Budget tracker

Database (Neon SQL editor)
- New database: run `schema.sql`.
- Existing database from an earlier version: run `migration.sql` only.
- Already up to date but want wallet card colours saved: run `migration-cards.sql` once (the app still works without it; colours just aren't remembered).
- Transfers between wallets and set-aside money: run `migration-transfers.sql` once. Until you do, adding a transfer or a set-aside entry shows a message asking you to run it; everything else keeps working.

Run locally
1. Copy `.env.example` to `.env` and fill in the values (`GEMINI_API_KEY` is optional, for the Bogart assistant).
2. `npm install`, then `npm run dev`.
3. `npm test` runs the logic, validation and keyboard-geometry tests.

Deploy
1. Push to GitHub (`.env` is ignored).
2. Vercel: Add New > Project > import the repo.
3. Add the same environment variables, then deploy.

iPhone: open the site in Safari, Share, Add to Home Screen. It then runs full-screen without Safari's bars.

Notes
- Pinch and double-tap zoom are disabled so the app behaves like a native one. iOS Safari ignores `user-scalable=no`, so the app also blocks the gesture events and sets `touch-action` itself.
- Keyboard handling lives in `useViewport` in `src/App.jsx`; the geometry maths is in `src/lib.js` and covered by `npm test`.

How the money numbers work
- Left to spend = allowance received minus everything spent. Unspent money stays, so there is no weekly reset to think about.
- Safe today = what is left, shared across the days remaining this week/month, minus what you already spent today.
- Transfers between your own wallets are never spending or income. A transfer fee is an expense.
- Set aside money sits in a wallet but is not part of the allowance.
