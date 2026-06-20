# Deploying MohCals (free, on Vercel)

MohCals uses **libSQL** for storage. Locally that's just a file (`./data/mohcals.db`); in
production you point it at a free **Turso** database so your data survives on Vercel's
serverless filesystem. Total cost: **$0** on the free tiers.

## 1. Create a free Turso database

1. Sign up at <https://turso.tech> and create a database (e.g. `mohcals`).
2. From the database page, copy:
   - the **database URL** (looks like `libsql://mohcals-you.turso.io`)
   - an **auth token** (create one if needed)

*(CLI alternative: `turso db create mohcals` → `turso db show mohcals --url` →
`turso db tokens create mohcals`.)*

You don't need to create any tables — MohCals creates them automatically on first run.

## 2. Put the code on GitHub

Unzip the source, then push it to a repo on **your** GitHub account:

```bash
cd mohcals
git init && git add -A && git commit -m "MohCals"
git branch -M main
git remote add origin https://github.com/<you>/mohcals.git
git push -u origin main
```

## 3. Import into Vercel

1. <https://vercel.com> → **Add New → Project** → import your repo. Framework auto-detects
   as **Next.js**; leave the build settings default.
2. Add **Environment Variables**:
   ```
   TURSO_DATABASE_URL  = libsql://mohcals-you.turso.io
   TURSO_AUTH_TOKEN    = ey...
   GEMINI_API_KEY      = ...        # FREE meal AI — https://aistudio.google.com/app/apikey
   DEMO_MODE           = 0
   ```
   The two Turso values are required (your data). `GEMINI_API_KEY` is the **free** photo/
   text analyzer. *(Alternatively use `ANTHROPIC_API_KEY` for Claude — more accurate but
   paid. If both are set, Gemini wins.)*
3. **Deploy**. You'll get a `https://your-app.vercel.app` URL.

> Leave all AI keys blank to ship in demo mode first (sample photo data, no key needed),
> then add `GEMINI_API_KEY` later and redeploy.

## 4. Use it on your phone

- Open the `https://…vercel.app` URL on your phone (HTTPS is required for the camera).
- iPhone: Share → **Add to Home Screen**. Android: menu → **Install app**. It launches
  full-screen with the MohCals icon.

Every push to your GitHub `main` auto-deploys.

---

## Local development

No database setup needed — it uses a local SQLite file:

```bash
npm install
cp .env.example .env     # leave Turso vars blank for local; key blank = demo mode
npm run dev              # http://localhost:3000
```

## Notes

- **Want to keep everything on one host with a disk instead?** Railway/Render also work
  (set the same env vars; Turso optional since they have persistent disks) — but those
  aren't free, which is why Vercel + Turso is the recommended path here.
- Meal photos are sent to Anthropic for analysis and are not stored.
