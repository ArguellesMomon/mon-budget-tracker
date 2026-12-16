# Budget tracker

Database (Neon SQL editor)
- New database: run `schema.sql`.
- Existing database from an earlier version: run `migration.sql` only.

Run locally
1. Copy `.env.example` to `.env` and fill in both values.
2. `npm install`, then `npm run dev`.
3. `npm test` runs the logic and validation tests.

Deploy
1. Push to GitHub (`.env` is ignored).
2. Vercel: Add New > Project > import the repo.
3. Add `DATABASE_URL` and `JWT_SECRET` under Environment Variables, then deploy.
