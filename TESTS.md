# Automated Tests — TokenTrim by Meterline

All automated tests run with **Vitest** (`node` environment) and are executed automatically in GitHub Actions (`.github/workflows/ci.yml`) on every push and pull request to `main`.

## How to Run

```bash
npm test              # single CI run (vitest run)
npm run test:watch    # interactive watch mode
```

Latest verified suite: **6 test files · 31 tests passing** (minimum requirement: 8 tests — ≥ 5 cost engine incl. double-count proof, ≥ 2 LLM output validation).

---

## Test Inventory

### 1. `src/__tests__/catalog.test.ts` (3 tests)
- **Includes ≥ 6 providers with open-weight coverage:** Confirms `openai`, `anthropic`, `google`, `mistral`, `deepseek`, and `together` (flagged `isOpenWeight: true`) all exist in `MODELS`.
- **Valid positive pricing, URLs, and checked date:** Verifies `PRICING_LAST_VERIFIED` is `YYYY-MM-DD`, catalog has ≥ 18 unique models, all token prices are positive, `batchDiscount` ∈ `[0, 1)`, official `https://` source URLs exist, and cache read rates are strictly lower than uncached input rates.
- **Complete quality-tier matrix across all 6 task types:** Ensures every model maps to a valid tier in every task type, every task has at least one `frontier`, `mid`, and `economy` model, and routing easy-traffic shares sit in `(0, 1)`.

### 2. `src/__tests__/cost-engine.test.ts` (12 tests)
- **Exact baseline monthly cost:** Verifies `gpt-6.2-astra` at 40k × (4,000 in / 500 out) equals `$2,080.00`.
- **No double-counting invariant proof:** Proves `currentMonthlyCost - optimizedMonthlyCost === downgrade + routing + caching + batch` down to `1e-6`, checks every intermediate stage subtotal, and asserts caching savings on the post-downgrade/post-routing mix are strictly less than caching savings on the replaced flagship model.
- **Quality requirement enforcement:** Confirms `"must stay frontier"` stays in `frontier`, `"good enough is fine"` stays in `{frontier, mid}`, and costs decrease monotonically toward `"cheapest that works"`.
- **Minimum caching prefix threshold:** Verifies `gemini-4-carbon` (`minPrefixTokens: 4096`) returns `$0` caching savings when prefix is only `1,500` tokens, with an explanatory note.
- **Unsupported caching provider:** Confirms `llama-3.3-70b-instruct` (Together AI, `caching: null`) returns `$0` caching savings.
- **Provider batch + caching stacking rules:** Proves **Anthropic** stacks 50% batch discount on top of cached rates while **OpenAI** takes `min(batchOnly, cachedOnly)` on batched tokens to prevent double-counting.
- **Unsupported Batch API provider:** Confirms `deepseek-v4-pro` (`batchDiscount: 0`) returns `$0` batch savings.
- **Routing skipped when already economy:** Confirms `llama-3.2-3b-instruct` does not apply routing (`levers.routing === 0`).
- **Routing applied on frontier/mid targets:** Confirms `claude-opus-5-5` on `classification/extraction` with `"must stay frontier"` routes the documented `70%` easy slice to the cheapest economy model.
- **Meterline 20% discount strictly post-lever:** Proves `meterlineAdditionalSavings === optimizedMonthlyCost * 0.20` and is strictly less than `20%` of the unoptimized bill.
- **Top 3 model options:** Confirms 3 unique eligible models are returned with the recommended model placed first.
- **Honest savings bands:** Verifies `high` (`≥ $1,000/mo`), `standard`, and `low` (`< $50/mo`) classification and confirms an already-optimal workload yields `$0` invented savings and `isAlreadyEfficient: true`.

### 3. `src/__tests__/intake-schema.test.ts` (7 tests — LLM Output Validation)
- **Valid multi-line payload:** Accepts well-formed JSON with `inferredFields` and `inferredReason`.
- **Empty output:** Rejects whitespace-only LLM responses.
- **Malformed JSON:** Rejects markdown-fenced or truncated JSON with a clear error message.
- **Hallucinated model IDs:** Rejects unrecognized `modelId` values (`"gpt-99-mega-fake"`).
- **Unexpected cost/savings keys:** `.strict()` rejects hallucinated fields like `estimatedMonthlyCost`.
- **Out-of-range shares & invalid enums:** Rejects `repeatedPrefixShare: 65` (must be `0..1`) and unknown `taskType`.
- **Empty lines array:** Rejects responses containing zero workload lines.

### 4. `src/__tests__/cost-guard.test.ts` (5 tests — Abuse Protection & Spend Cap)
- **Salted IP hashing:** Confirms raw IP addresses are never stored and distinct IPs hash differently.
- **Fixed-window per-IP rate limiting:** Blocks excess calls with `retryAfterSeconds > 0` and resets cleanly once the window expires.
- **Daily spend cap enforcement:** Blocks calls once projected spend crosses the configured cap (`$0.005` worst-case reservation per call).
- **Hard `$5/day` ceiling guard:** Confirms setting `LLM_DAILY_SPEND_CAP_USD=500` cannot override above `$5/day`.
- **Conservative token cost estimate:** Confirms positive worst-case paid-equivalent cost calculation.

### 5. `src/__tests__/sanitize.test.ts` (1 test — Public Report Privacy)
- **PII stripping:** Guarantees `email`, `companyName`, `role`, and `spendBand` never appear anywhere inside the serialized output of `sanitizePublicReport()`.

### 6. `src/__tests__/email-and-slug.test.ts` (3 tests — Share Slugs & Emails)
- **Unique non-guessable slugs:** Generates 50 unique 12-char URL-safe base64url slugs.
- **High-savings email content & XSS escaping:** Verifies annual savings figure, share URL, HTML escaping of untrusted characters, PII notice, and Meterline review note above `$1,000/mo`.
- **Honest low-savings email:** Verifies reports under `$50/mo` omit the sales pitch and display honest lean-stack messaging.
