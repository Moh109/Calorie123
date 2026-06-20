# MohCals 🟢

**Personalized AI calorie & macro tracker.** Set your goal, snap a photo of a meal, and
MohCals breaks it into calories and macros and tracks it against targets calculated for
your body and goal. A private, single-user app with a clean WHOOP-inspired interface.

> Developed by **Muhammad**.

## Features

- 🧮 **Personalized setup** — enter sex, age, height, weight, activity and goal (bulk /
  maintain / cut) + pace; it calculates your daily calories & macros using Mifflin-St Jeor
  BMR → TDEE → goal adjustment (the standard Cal AI / MyFitnessPal method). Metric or
  imperial. Re-run or hand-tune anytime.
- 📷 **Photo → macros** — Claude vision identifies each food, estimates the portion using
  visual references, and accounts for hidden oil & sauces. Every estimate is editable
  before you log it.
- 🔎 **Accurate food search** — packaged & whole foods via
  [USDA FoodData Central](https://fdc.nal.usda.gov/), scaled to grams.
- 🎯 **WHOOP-style dashboard** — a calorie ring with protein/carbs/fat mini-rings against
  your targets, on a deep-black, responsive layout (phone → desktop).
- 📅 **Daily history**, stored locally in SQLite. No accounts, no cloud.

## Stack

Next.js (App Router) · TypeScript · Tailwind · libSQL (local file in dev, Turso in prod) ·
Claude (Anthropic) vision.

To deploy free on Vercel, see [DEPLOY.md](./DEPLOY.md).

---

## Test it (fastest path) ✅

You can run the **entire app with zero setup keys** thanks to built-in **demo mode** —
the photo analyzer returns realistic sample data so every screen is clickable.

```bash
npm install
cp .env.example .env   # leave ANTHROPIC_API_KEY blank to stay in demo mode
npm run dev
```

Open <http://localhost:3000> and you can:

1. Complete the **setup** flow → watch your targets calculate live.
2. Go to **Add → Photo**, pick any image → get a sample breakdown → **Log** it.
3. Go to **Add → Search**, search a real food (e.g. "chicken breast") → set grams → add.
   *(Search uses USDA's `DEMO_KEY` out of the box.)*
4. See the **Today** dashboard rings fill, browse days, tweak **Targets**.

> Requires [Node.js](https://nodejs.org) 18+. That's the only prerequisite.

### Turn on real photo analysis

Add your Anthropic key to `.env` and restart:

```env
ANTHROPIC_API_KEY=sk-ant-...
DEMO_MODE=0
```

Get a key at <https://console.anthropic.com/>. For accurate search at higher volume, also
grab a free USDA key (<https://fdc.nal.usda.gov/api-key-signup.html>) and set `USDA_API_KEY`.

### Using the camera on your phone

Mobile browsers require **HTTPS** for the camera. While `npm run dev` is running, expose it:

```bash
npx ngrok http 3000
```

Open the `https://…` URL ngrok prints on your phone — camera capture and all. For an
always-on version, deploy to a host with a persistent disk (Railway, Render, Fly.io) so the
SQLite file survives restarts.

---

## Data & privacy

- In local dev, everything is stored in `./data/mohcals.db` (override with `DATA_DIR`). In
  production it's your private Turso database.
- Meal photos are sent to the Anthropic API for analysis and **not** stored by the app.
- Back up `./data/` to keep your history; it's git-ignored by default.

## How accuracy works

- **Targets** use the same BMR/TDEE formulas as the major fitness apps.
- **Photos** are AI estimates — Claude flags low-confidence items and you can correct any
  number before logging. For packaged foods, prefer **Search** (real USDA values).

## Project layout

```
src/
  app/
    page.tsx              # shell: Today / Add / Targets + bottom nav
    api/
      analyze/            # POST a photo → Claude vision (or demo data) → macros
      foods/search/       # GET ?q= → USDA FoodData Central
      entries/            # GET/POST log entries, DELETE /[id]
      profile/            # PUT stats → compute & save targets
      settings/           # GET targets+profile, PUT manual target override
  components/             # Dashboard, ProfileForm, Onboarding, AddPhoto, AddSearch,
                          # Settings, Footer, Wordmark, icons
  lib/
    targets.ts            # BMR/TDEE/macro math + Profile schema + unit helpers
    anthropic.ts          # Claude vision call + prompt + demo mode
    usda.ts               # USDA search + scaling
    db.ts                 # SQLite (entries + settings/profile)
    types.ts, util.ts
```
