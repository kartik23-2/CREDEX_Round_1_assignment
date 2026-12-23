# Architecture — TokenTrim by Meterline

TokenTrim is a full-stack **Next.js 15 (App Router)** application designed around one core engineering principle: **use an LLM only for messy natural-language extraction, and keep every dollar, tier, and recommendation strictly deterministic.**

---

## System Diagram

```mermaid
flowchart TD
    V["Cold Visitor (Browser)"] --> UI["Next.js App Router UI<br/>(Intake + Multi-line Form + Results)"]
    UI <--> LS["localStorage<br/>(versioned draft state)"]

    UI -->|"POST /api/intake<br/>(optional plain English)"| GUARD["Abuse & Cost Guard<br/>(length, hashed-IP RL, $4/day cap)"]
    GUARD -->|"Allowed"| LLM["Gemini Free Tier<br/>(native responseSchema, 10s timeout)"]
    LLM -.->|"Primary fails"| GROQ["Groq Free Tier Fallback<br/>(json_object mode)"]
    LLM --> ZOD["Strict Zod Validation<br/>(.strict() + catalog enum)"]
    GROQ --> ZOD
    ZOD -->|"Editable fields + Inferred badges"| UI
    GUARD -.->|"429 / 503 / disabled"| UI

    UI -->|"User clicks Calculate"| ENG["Deterministic Cost Engine<br/>(downgrade → routing → caching → batch → 20%)"]
    ENG --> UI

    UI -->|"POST /api/reports<br/>(only AFTER seeing results)"| RAPI["Report API<br/>(honeypot, RL, email cooldown,<br/>server-side recompute)"]
    RAPI --> DB[("Neon Serverless Postgres<br/>(Drizzle ORM)")]
    RAPI --> EMAIL["Resend Transactional Email<br/>(link to /r/[slug])"]

    UI -->|"POST /api/alerts<br/>(if savings < $50/mo)"| DB

    PUB["Shared Link Visitor / Crawler"] -->|"GET /r/[slug]"| SAN["PII Sanitizer<br/>(strips email, company, role)"]
    DB --> SAN
    SAN --> RP["Public Report Page<br/>(/r/[slug])"]
    SAN --> OG["Dynamic OG Image<br/>(/r/[slug]/opengraph-image)"]
```

---

## Data Flow: Plain-English Input → Final Shareable Report

1. **Cold Arrival & Local Draft:** Visitor lands on `/` with zero login required. Sample presets work immediately; every manual edit persists to versioned `localStorage` (`tokentrim_workload_state_v1`) so page reloads never lose form state.
2. **Optional AI Extraction (`POST /api/intake`):**
   - Server verifies `AI_INTAKE_ENABLED !== "false"` and input length is `10..1,500` chars.
   - `cost-guard.ts` hashes the visitor IP with SHA-256 + `IP_HASH_SALT`, checks per-IP burst (`3/min`) and hourly (`12/hr`) limits, and **atomically reserves** worst-case cost (`$0.005`) against the global daily ceiling (`$4.00` buffer under the `$5.00/day` mandate) **before** calling the provider.
   - Calls Google Gemini (`gemini-2.5-flash-lite`) with native `responseSchema` enum locks and a `10s` `AbortController` timeout. Falls back to Groq if configured and primary fails.
   - Output is parsed with `intakeLlmOutputSchema.strict()` — rejecting unknown `modelId`s, extra cost fields, or out-of-range shares. Actual estimated token cost is recorded post-call.
3. **Mandatory Review Gate:** Extracted lines populate the editable form — **no cost is calculated yet**. Every guessed field displays an amber **`Inferred`** badge alongside a plain-English assumption note. If AI fails, times out, hits a cap, or is disabled, a calm alert routes the user directly to the manual form.
4. **Deterministic Calculation (`src/lib/cost-engine/`):** On clicking **Calculate savings**, the ordered pipeline computes:
   - `Stage 0` — Current uncached list baseline
   - `Stage 1` — Model downgrade (cheapest eligible model matching task + quality tier)
   - `Stage 2` — Routing easy traffic to an economy model (skipped if already economy)
   - `Stage 3` — Prompt caching on the active post-downgrade/routing mix using real write/read prices and minimum token thresholds
   - `Stage 4` — 24h Batch API discount (stacks with caching only on Anthropic; non-stacking `min(batchOnly, cachedOnly)` elsewhere)
   - `Stage 5` — Meterline flat 20% committed capacity strictly on post-lever list spend
5. **Post-Results Lead Capture (`POST /api/reports` & `POST /api/alerts`):**
   - Offered **only after** the user sees their full results (high-savings `≥ $1,000/mo` users see Meterline call CTA; low-savings `< $50/mo` users see honest lean-stack notice + price-drop alert signup).
   - Server checks honeypot, IP rate limit (`5/10 min`), and per-email cooldown (`1/5 min`), **recomputes all costs server-side** (never trusting client totals), persists `reports` + optional `leads` in Neon Postgres, and sends a Resend email with the unique 12-char base64url `/r/[slug]` URL.
6. **Public Share & Growth Loop (`/r/[slug]`):**
   - Server Component queries **only** non-PII columns through `sanitizePublicReport()` (email, company, role, and spend band are never selected or serialized).
   - `/r/[slug]/opengraph-image.tsx` dynamically renders a `1200×630` PNG displaying exact savings via `next/og`, paired with Twitter/X `summary_large_image` tags and a *"Run your own free audit"* CTA back to `/?ref=share`.

---

## Why This Stack

- **Next.js 15 (App Router) + React 19 + TypeScript strict:** One typed repo handles landing page, API routes, dynamic SSR share URLs, and native `next/og` image generation with zero extra services.
- **Tailwind CSS v4 + custom accessible SVG/HTML charts:** No prebuilt dashboard template (assignment constraint), accessible semantic markup (table fallbacks for charts), and tiny First Load JS (`140 kB` on `/`, `130 kB` on `/r/[slug]`) for fast mobile Lighthouse scores.
- **Zod:** Single validation contract shared across client forms, `localStorage` hydration, LLM JSON output, and API request bodies.
- **Google Gemini free tier + Groq fallback (raw `fetch`):** Requires no credit card, enforces native `responseSchema` at decode time, and avoids heavy SDK bundle bloat.
- **Neon Serverless Postgres + Drizzle ORM:** True relational persistence, typed queries, free tier, and HTTP serverless pooling ideal for Vercel.
- **Resend:** Fast TypeScript SDK, reliable free tier, clean HTML + plain-text report links.

---

## Keeping LLM Cost & Latency Bounded

| Control | Limit / Implementation | Behavior When Triggered |
| --- | --- | --- |
| **Free-tier primary key** | Google AI Studio (no card attached) | Physically impossible to bill > `$0/day` |
| **Hard global daily cap** | `$4.00/day` worst-case eq. & `300 req/day` (atomic Postgres row lock) | Returns `503` + UI routes user smoothly to manual form |
| **Per-IP rate limits** | `3 req/min` burst, `12 req/hr` (salted SHA-256 IP key) | Returns `429` + `Retry-After` + manual fallback |
| **Input & output caps** | `1,500` input chars max; `1,200` output tokens max | Rejects `400` client & server side |
| **Timeout** | `10s` `AbortController` | Returns `504` + instant manual fallback |
| **No AI in math** | LLM strictly called in `/api/intake` only | Zero latency/cost on recalculations or shared links |

---

## What We'd Change for 10,000 Reports / Day

1. **Move rate limiting & spend counters to Redis / Upstash:** Postgres row upserts work cleanly at hundreds/day, but at 10k reports/day (~7/min average, 100+/min launch spikes) Redis atomic `INCR`/`LUA` scripts cut DB write pressure and cut auth/check latency from ~40ms to `< 5ms`.
2. **Cache identical public report reads & OG images at the CDN edge:** `/r/[slug]` payloads are immutable snapshots — add `Cache-Control: public, s-maxage=86400, immutable` on both `/r/[slug]` and `/r/[slug]/opengraph-image` so viral HN/X traffic costs zero DB queries and zero `ImageResponse` CPU renders after the first hit.
3. **Deduplicate & queue transactional emails:** Offload Resend sends to a background queue (Inngest / SQS / QStash) with retries, bounce tracking, and a verified custom sending domain (`DKIM`/`DMARC`) so API latency never depends on SMTP/email provider latency.
4. **Add semantic caching for common intake prompts:** Normalize popular sample descriptions (`SHA-256` of lowercased prompt) and serve validated extractions from Redis before calling the LLM — cutting intake cost and p95 latency dramatically.
5. **Move model pricing & benchmark tiers to a versioned DB table + admin audit job:** Enable automated weekly diff checks against provider pricing pages, powering proactive **price-change alert emails** to saved `price_alerts` subscribers.
6. **Observability & abuse hardening:** Add Cloudflare Turnstile on `/api/reports` & `/api/intake`, structured logs (Sentry/OpenTelemetry), daily Slack alerts for cap hits, and read replicas for analytics queries on `reports` & `leads`.
