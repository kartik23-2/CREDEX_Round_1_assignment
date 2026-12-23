# Metrics — TokenTrim by Meterline

TokenTrim is a **periodic lead-generation diagnostic**: an engineering lead runs it when an invoice spikes or during quarterly infra reviews—typically **2–4 times per year**, not every morning. **Daily Active Users (DAU) is the wrong metric** because high DAU would mean users are confused or checking a calculator instead of shipping fixes.

## North Star Metric
**Qualified High-Savings Reports (`≥ $1,000/mo` potential savings with a verified email)** per month.

Why this metric:
- Captures **genuine user value** (we uncovered meaningful waste they care enough to save and email themselves).
- Captures **business value for Meterline** (teams overspending `≥ $1,000/mo` are the exact ICP who benefit from committed capacity and routing).
- Cannot be gamed by bouncing cold visitors or inflating vanity pageviews.

## Three Input Metrics That Drive It
1. **Calculation Completion Rate** (`calculated_report / landing_view`): Measures whether the hero copy, plain-English intake, and manual form friction allow cold visitors to reach an instant breakdown. Target: **≥ 35%**.
2. **Trust-to-Save Rate** (`email_saved_report / calculated_report`): Because email is asked *only after* results appear, this directly measures whether users **believe** our math and want to keep/share it. Target: **≥ 20%**.
3. **Share Loop Coefficient** (`new_sessions_from_ref_share / saved_reports`): Tracks how many peer engineers click a shared `/r/[slug]` link (`?ref=share`) and run their own audit. Target: **≥ 0.25** (every 4 saved reports spark at least 1 new audit).

*(Secondary guardrail: **High-savings → Call Booked Rate**, target **≥ 10%**, plus **Honest Lean-Stack Alert Signup Rate** on `< $50/mo` reports to verify trust among efficient teams.)*

## What We'd Instrument First
Week-1 events (privacy-safe, cookieless server/client events with zero raw prompt text logged):
1. `page_view` (tagged with `utm_source` or `ref=share`)
2. `intake_submitted` → `intake_succeeded` / `intake_fallback_manual` (with reason: `timeout`, `invalid_json`, `rate_limited`, `cap_reached`, `disabled`)
3. `calculation_completed` (buckets: `savings_band: high | standard | low`, `line_count`, `used_ai_intake: bool`)
4. `report_saved` (`savings_band`, `source: report_save | meterline_call`)
5. `share_link_copied` / `public_report_viewed` (by unique visitor hash)

## What Number Would Make Us Change Direction
- If **after 200 completed calculations**, **Trust-to-Save Rate is `< 8%`** (or `< 5%` of `high` savings users request a call), our output isn't credible enough to sell off—we would stop chasing more traffic and pivot directly to **higher-trust proof** (CSV usage import from real OpenAI/Anthropic bills + side-by-side live quality spot-checks) before spending another hour on distribution.
- If **AI intake fallback rate exceeds `20%`** across real inputs, we would tighten the intake schema or downgrade the default CTA to a 1-click preset picker so extraction never slows visitors down.
