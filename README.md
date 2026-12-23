# TokenTrim by Meterline

**TokenTrim** is a free LLM cost-optimization audit built for engineering leads and technical founders who pay monthly LLM API bills and suspect they are overspending on flagship models. Visitors describe their workload in plain English (or enter token volumes manually) to get an instant, deterministic breakdown across six providers, non-double-counted savings levers, and a shareable public report link—with no login required.

- **Live Deployed URL:** `[ADD VERCEL DEPLOYED URL AFTER DEPLOY]`
- **Demo Video (60–90s):** `[ADD LOOM OR UNLISTED YOUTUBE URL]`
- **Repository:** https://github.com/kartik23-2/CREDEX_Round_1_assignment

---

## Screenshots

> Add 3+ live screenshots into `docs/screenshots/` after deploying to Vercel:
> 1. `docs/screenshots/01-intake-and-form.png` — Landing hero, plain-English intake, and `Inferred` review banner
> 2. `docs/screenshots/02-results-dashboard.png` — Headline KPIs, ordered lever chart, and top-3 model comparison
> 3. `docs/screenshots/03-share-and-thresholds.png` — High-savings Meterline card / honest `< $50/mo` alert / `/r/[slug]` OG card

---

## Features Implemented (All 6 MVP Features)

1. **Multi-line Workload Input:** 6 verified providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Together AI / Meta Llama`), 18 models, all 8 required fields per line, sample presets, and versioned `localStorage` persistence across page reloads.
2. **Plain-English AI Intake (`POST /api/intake`):** Optional helper using Google Gemini free tier (with Groq fallback), native `responseSchema`, strict `.strict()` Zod validation, mandatory review-before-calculation banner, amber **`Inferred`** badges, and instant manual fallback if AI fails, times out, hits a cap, or is turned off (`AI_INTAKE_ENABLED=false`).
3. **Deterministic Cost Engine (`src/lib/cost-engine/`):** Ordered lever pipeline (`downgrade → routing → caching → batch → Meterline 20%`) with zero double-counting, verified official pricing (`PRICING_SOURCES.md`), benchmark-backed tiers (`MODEL_TIERS.md`), and provider-accurate caching/batch stacking rules.
4. **Results Dashboard:** Headline KPIs, accessible custom horizontal lever chart (with screen-reader table fallback), per-line `current → change → savings` summary + one-sentence reason, top-3 model comparison table, prominent `> $1,000/mo` Meterline call CTA, and honest `< $50/mo` lean-stack price-drop alert signup.
5. **Lead Capture, Storage, Email & Abuse Protection:** Email asked *only after* results are visible; optional company/role/spend band; honeypot trap; salted SHA-256 IP rate limiting; hard global daily LLM safety cap (`$4.00/day` buffer under `$5.00/day` mandate); Neon Postgres + Drizzle storage; Resend transactional email.
6. **Shareable Public URL & Dynamic OG Image (`/r/[slug]`):** Unique 12-char base64url report links that strictly strip email, company name, role, and spend band; dynamic `1200×630` PNG Open Graph image via `next/og`; Twitter/X `summary_large_image` tags; viral *"Run your own free audit"* CTA.

---

## Quick Start

### 1. Install & Run Locally

```bash
git clone https://github.com/kartik23-2/CREDEX_Round_1_assignment.git
cd CREDEX_Round_1_assignment
npm install
cp .env.example .env.local
# Fill in your keys in .env.local (app still runs locally in manual-only mode without keys!)
npm run db:push   # once DATABASE_URL is set to your Neon Postgres URL
npm run dev
```

Open `http://localhost:3000`.

### 2. Verify Quality Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 3. Deploy (Vercel + Neon + Resend)

1. Create a free **Neon** Postgres database and copy `DATABASE_URL`.
2. Push schema: `npx drizzle-kit push` (with `DATABASE_URL` set).
3. Create a free **Google AI Studio** key (`GEMINI_API_KEY` — no credit card required) and optionally a free **Groq** key (`GROQ_API_KEY`).
4. Create a free **Resend** API key (`RESEND_API_KEY`).
5. Import this GitHub repo into **Vercel**, add all env vars from `.env.example` (setting `NEXT_PUBLIC_APP_URL` to your live Vercel URL and generating a random `IP_HASH_SALT` with `openssl rand -hex 32`), and deploy.

### Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes (prod) | Base URL for email links, OG metadata, and share URLs |
| `AI_INTAKE_ENABLED` | Optional | Set `"false"` to disable AI intake and run manual-only mode |
| `GEMINI_API_KEY` | Optional | Primary free-tier Google AI Studio intake key (server-only) |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash-lite` |
| `GROQ_API_KEY` | Optional | Optional free-tier Groq fallback intake key (server-only) |
| `LLM_DAILY_SPEND_CAP_USD` | Optional | Hard app ceiling (defaults to `4.00`, never exceeds `5.00`) |
| `LLM_DAILY_REQUEST_CAP` | Optional | Max daily intake requests (defaults to `300`) |
| `DATABASE_URL` | Yes (saves) | Neon Serverless Postgres connection string |
| `IP_HASH_SALT` | Yes (prod) | Random hex salt used to SHA-256 hash IPs in `rate_limits` |
| `RESEND_API_KEY` | Yes (email) | Resend transactional email API key |
| `RESEND_FROM_EMAIL` | Optional | Sender address (defaults to `TokenTrim <onboarding@resend.dev>`) |

---

## Decisions (5 Key Trade-offs & Why)

1. **Deterministic math, LLM strictly for intake:** Letting an LLM estimate costs or pick models invites hallucinations and breaks trust with engineers who double-check bills in spreadsheets. Restricting the LLM to extracting editable JSON fields (behind `.strict()` Zod validation and a mandatory review gate) keeps accuracy 100% auditable and allows the app to function completely with AI turned off.
2. **Ordered lever pipeline (`downgrade → routing → caching → batch`) + per-provider stacking rules:** Computing caching on a flagship model you just recommended replacing double-counts savings. Applying levers strictly sequentially—and modeling Anthropic as batch+cache stackable while using `min(batchOnly, cachedOnly)` for OpenAI/Google/Mistral/Together—produces slightly smaller, much more defensible numbers.
3. **Free-tier Gemini (`fetch` + native `responseSchema`) instead of a paid SDK:** Avoiding a paid billing key guarantees zero runaway spend even under attack, and skipping the heavy vendor SDK keeps server dependencies light while atomic Postgres spend caps (`$4/day` buffer) keep the app production-safe if a paid key is swapped in later.
4. **Custom accessible horizontal bar chart instead of Recharts:** Recharts adds substantial client JS for a single 5-bar savings breakdown. A clean semantic Tailwind/HTML bar chart paired with an `sr-only` data table keeps `/` First Load JS at `140 kB` and preserves full keyboard and screen-reader accessibility.
5. **Postgres-backed rate limiting & spend caps over in-memory Maps (or Redis):** In-memory limits reset on every serverless cold start. Using atomic upserts in our existing Neon Postgres database keeps rate limiting and daily spend caps durable across Vercel instances without introducing a second free-tier vendor before traffic justifies Redis (documented in `ARCHITECTURE.md` under 10k reports/day scaling).

---

## Required Submission Docs Index

- Engineering: [ARCHITECTURE.md](./ARCHITECTURE.md) · [BUILD_LOG.md](./BUILD_LOG.md) · [RETRO.md](./RETRO.md) · [TESTS.md](./TESTS.md) · [PRICING_SOURCES.md](./PRICING_SOURCES.md) · [MODEL_TIERS.md](./MODEL_TIERS.md) · [PROMPTS.md](./PROMPTS.md)
- Entrepreneurial: [GTM.md](./GTM.md) · [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY.md](./LANDING_COPY.md) · [METRICS.md](./METRICS.md)
