# Budget tracker

Database (Neon SQL editor)
- New database: run `schema.sql`.
- Existing database from an earlier version: run `migration.sql` only.

Run locally
1. Copy `.env.example` to `.env` and fill in the values (`GEMINI_API_KEY` is optional, for the Bogart assistant).
2. `npm install`, then `npm run dev`.
3. `npm test` runs the logic, validation and keyboard-geometry tests.

Deploy
1. Push to GitHub (`.env` is ignored).
2. Vercel: Add New > Project > import the repo.
3. Add the same environment variables, then deploy.

iPhone: open the site in Safari, Share, Add to Home Screen. It then runs full-screen without Safari's bars.
