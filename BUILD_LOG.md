# Build Log

## Day 1 — 2026-12-21
**Hours worked:** 3
**Shipped today:** Renamed `Readme.md` to exact `README.md`, scaffolded Next.js 15 (App Router) with strict TypeScript, Tailwind CSS v4, ESLint, and Vitest, added `.env.example` and `.github/workflows/ci.yml`, verified live December 2026 pricing from official docs for 6 providers (`PRICING_SOURCES.md` + `src/data/models.ts`), authored benchmark-backed quality tiers across all 6 task types (`MODEL_TIERS.md` + `src/data/model-tiers.ts`), and added catalog integrity tests.
**Learned:** Live pricing changed significantly from older assumptions — DeepSeek retired `deepseek-chat`/`deepseek-reasoner` in favor of two unified V4 models with peak/off-peak rates, Anthropic explicitly stacks prompt caching with Batch API while OpenAI/Mistral/Google/Groq have distinct caveats, and Google AI Studio offers a no-card free tier with native `responseSchema` structured output.
**Stuck on:** DeepSeek only exposes two active API models right now rather than three; resolved by documenting that honestly in `PRICING_SOURCES.md` and using peak-hour rates conservatively so baseline cost estimates never over-promise. Also need to book 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md` early so feedback lands before Day 4 UI polish.
**Tomorrow:** Implement Zod schemas (`workload`, `intake`, `lead`), build the pure deterministic cost engine with ordered non-double-counting levers (downgrade → routing → caching → batch → Meterline 20%), write 10+ unit tests covering every lever and double-count prevention, and build the persistent multi-line manual workload form.

## Day 2 — 2026-12-22
**Hours worked:** 0
**Shipped today:** Took a scheduled break day between Day 1 foundation work and the core engine sprint.
**Learned:** Leaving Day 2 logged honestly with `0` hours keeps the build log aligned with `git log` rather than padding entries.
**Stuck on:** Nothing blocking code; still waiting on replies for customer interview scheduling.
**Tomorrow:** Build Zod schemas, the pure deterministic ordered cost engine, unit tests (including double-counting prevention), and the persistent multi-line manual workload form.

## Day 3 — 2026-12-23
**Hours worked:** 8
**Shipped today:** Added strict Zod schemas, deterministic ordered cost engine (`downgrade -> routing -> caching -> batch -> Meterline 20%`), 31 automated unit tests (catalog, cost engine incl. double-count proof, intake schema, abuse guard, PII sanitizer, slug/email escaping), persistent multi-line workload form with presets, Neon Postgres + Drizzle schema, atomic IP rate limiting & daily spend safety cap, free-tier Gemini plain-English intake (`POST /api/intake` with Groq fallback & review-before-calculate gate), `PROMPTS.md`, full Results Dashboard (big KPIs, zero-dependency accessible lever chart, per-line breakdown, top-3 model comparison table, honest `< $50/mo` price-alert signup, prominent `> $1,000/mo` Meterline CTA), Lead Capture modal + Resend email (`POST /api/reports`, `GET /api/reports/[slug]`, `POST /api/alerts`), `LANDING_COPY.md`, mocked social proof band, and FAQ accordion.
**Learned:** Building a custom accessible horizontal bar chart instead of pulling in a heavy charting library kept `/` First Load JS tiny for mobile Lighthouse Performance while still providing a screen-reader data table fallback.
**Stuck on:** Needed strict server-side recomputation on `POST /api/reports` (never trusting client totals) and added an email-level 5-minute cooldown alongside IP rate limiting so nobody can abuse the form to email-bomb a third-party inbox.
**Tomorrow:** Build public shareable report page (`/r/[slug]`), dynamic Open Graph savings image (`/r/[slug]/opengraph-image.tsx`), Twitter/X card meta tags, deploy live to Vercel + Neon + Resend, and run mobile Lighthouse checks.
