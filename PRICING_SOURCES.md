# Pricing Sources

Every token price, prompt-caching rate, and batch discount used by **TokenTrim** (`src/data/models.ts`) is sourced from official provider pricing documentation and checked on **2026-12-21**.

Prices are USD per **1,000,000 (1M) tokens** on standard short-context global/on-demand tiers.

---

## OpenAI
- gpt-6.2-astra: input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
- gpt-6-luna: input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
- Prompt caching: write (30 min TTL) 1.25× base input ($10.00 / $2.50 / $0.125) / read $0.40 / $0.10 / $0.01 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
- Batch pricing: 50% off standard input and output rates (24-hour async window); modeled conservatively as non-stacking with prompt caching on batched tokens — https://openai.com/api/pricing/ — checked 2026-12-21

## Anthropic
- claude-opus-5-5: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- claude-sonnet-5-5: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- claude-haiku-5-5 (≤100k tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching: write (5 min TTL) $5.00 / $2.50 / $0.125 per 1M tokens / read $0.20 / $0.10 / $0.01 per 1M tokens (1.25× write; 0.05× read on Opus/Sonnet, 0.10× read on Haiku) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch pricing: 50% off standard input and output rates via Message Batches API; prompt caching stacks with batch (best-effort hit rates) — https://platform.claude.com/docs/en/build-with-claude/batch-processing — checked 2026-12-21

## Google (Gemini)
- gemini-4-carbon: input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- gemini-4-hydrogen: input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Prompt caching: Gemini 4 implicit caching (≥4,096 token prefix) write $0.00 surcharge until 2027-01-12 (modeled conservatively as 1.0× base input today) / read $0.20 (Carbon) / $0.075 (Hydrogen) per 1M tokens (95% discount); Flash-Lite explicit caching read $0.03 per 1M tokens (90% discount) plus $1.00/1M tokens/hour storage note — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- Batch pricing: 50% off standard input and output rates via Gemini Batch API; modeled conservatively as non-stacking with caching on batched tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21

## Mistral
- mistral-large-4: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-21
- mistral-5-flash: input $0.21 / output $0.60 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-21
- mistral-5-nano: input $0.105 / output $0.30 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-21
- Prompt caching: write 1.0× base input (no separate write surcharge documented) / read $0.07 (Large 4) / $0.025 (Flash) / $0.0125 (Nano) per 1M tokens via `prompt_cache_key` (64-token blocks) — https://docs.mistral.ai/capabilities/prompt_caching/ — checked 2026-12-21
- Batch pricing: 50% off standard input and output rates (24-hour async window); modeled conservatively as non-stacking with caching on batched tokens — https://mistral.ai/pricing/ — checked 2026-12-21

## DeepSeek
- deepseek-v4-pro (peak hours list rate): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- deepseek-flash (DeepSeek-V4.1-Flash, peak hours list rate): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Prompt caching: automatic context caching; write 1.0× cache-miss rate / read (cache hit) $0.044 (`deepseek-v4-pro`) / $0.006 (`deepseek-flash`) per 1M tokens (peak rates) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Batch pricing: not offered as a separate 24-hour Batch API (0% batch discount modeled); DeepSeek instead offers 50% off-peak pricing outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri, which we note qualitatively without overstating baseline savings — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Note on model count: DeepSeek retired separate `deepseek-chat` and `deepseek-reasoner` endpoints and currently exposes two unified V4 models (with thinking mode built into both). We list both honestly rather than inventing a third tier.

## Together AI (Hosted Open-Weight — Meta Llama)
- llama-3.1-405b-instruct: input $3.50 / output $3.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- llama-3.3-70b-instruct: input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- llama-3.1-8b-instruct-turbo: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- llama-3.2-3b-instruct: input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- Prompt caching: not modeled (0% discount assumed for conservative baseline across serverless Llama endpoints) — https://www.together.ai/pricing — checked 2026-12-21
- Batch pricing: 50% off eligible serverless models (24-hour async window) — https://www.together.ai/pricing — checked 2026-12-21
