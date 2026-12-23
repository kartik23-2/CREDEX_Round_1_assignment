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
**Hours worked:** 5.5
**Shipped today:** Added strict Zod schemas (`workload.ts`, `intake.ts`, `lead.ts`), implemented the pure deterministic cost engine with ordered non-double-counting levers (`downgrade -> routing -> caching -> batch -> Meterline 20%`), added 28 automated unit tests (catalog, cost engine incl. double-count proof & stacking rules, intake schema validation, abuse guard/spend cap, PII sanitizer), added safe versioned `localStorage` persistence and presets, built the multi-line workload form, added Neon Postgres + Drizzle schema, built atomic IP rate limiting & daily spend safety cap (`cost-guard.ts`), shipped free-tier Gemini plain-English intake (`POST /api/intake`) with optional Groq fallback, review-before-calculate banner with inferred badges, graceful manual fallback, `/api/health`, and `PROMPTS.md`.
**Learned:** Separating `batchStacksWithCache` per provider avoids over-promising savings, and reserving worst-case spend (`$0.005`) *before* calling the LLM closes concurrency race conditions against the `$5/day` ceiling.
**Stuck on:** Needed careful tuple typing on `TASK_TYPES`/`QUALITY_REQUIREMENTS` for strict Zod enums, kept SSR/client hydration clean via `useEffect` storage load, and verified `cost-guard.ts` falls back cleanly to in-memory limiting when `DATABASE_URL` isn't configured in local dev.
**Tomorrow:** Build the full polished Results Dashboard (big KPIs, accessible lever contribution chart, per-line breakdown, top-3 model comparison table, honest `< $50/mo` price-alert signup, prominent `> $1,000/mo` Meterline CTA), wire lead capture + Neon persistence + Resend transactional email (`POST /api/reports`, `POST /api/alerts`), and build `LANDING_COPY.md`.
