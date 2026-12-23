# Unit Economics — TokenTrim by Meterline

## What a Converted Customer Is Worth (LTV)
Meterline sells committed-use LLM API capacity (assumed flat **20% discount** off list) plus an intelligent routing gateway. Target mid-market/Series A customers in our GTM spend **$8,000/month** on list APIs before optimizing.

- **Post-optimization list spend:** Assume customers trim ~30% via TokenTrim levers → **$5,600/month** baseline.
- **Meterline billed revenue (20% committed discount):** `$5,600 × 0.80 =` **$4,480/month** (**$53,760/year** contract value — or **$18,000–$24,000 ARR** net-new *software/margin* base if we account conservatively for wholesale capacity cost).
- **Assumed gross margin:** **22%** blended on committed API resale + routing gateway fees (conservative, assuming Meterline buys bulk capacity at ~35–38% off list and passes 20% to the customer).
  - Monthly gross profit per customer: `$4,480 × 0.22 =` **$985/month** (**$11,827/year**).
- **Assumed average retention:** **24 months** (committed annual contracts with ~85% annual logo retention).
- **Conservative Customer LTV (gross profit):** `$985 × 24 =` **$23,640** *(or ~$14k–$16k after sales/onboarding servicing cost)*.

> **Note:** On a **net-revenue/take-rate** basis (counting Meterline's 22% margin spread as true ARR rather than pass-through token spend), one customer is worth **~$11,827 net ARR**. Below we model the **gross contract ARR** (`$53.8k` / avg `$25k` blended across smaller Seed accounts) and show the **net margin check** explicitly.

## Customer Acquisition Cost (CAC) by GTM Channel
Assuming founder/intern time valued at **$50/hr**, free-tier infra (**$0–$25/mo** hosting/DB/Resend + **< $1/mo** free Gemini intake):

| Channel | Monthly Direct + Time Cost | Reports / mo | Paid CAC (at 2.5% report → customer) |
| --- | ---: | ---: | ---: |
| Warm founder outreach (X/HN/alumni) | $400 (8 hrs) | 30 | **~$530** |
| `Show HN` + teardown threads | $600 (12 hrs) | 120 | **~$200** |
| Community answers (Reddit/Discord) | $300 (6 hrs) | 40 | **~$300** |
| Newsletter placements (earned) | $250 (5 hrs) | 80 | **~$125** |
| Meterline gateway benchmark email | $200 (4 hrs) | 60 | **~$133** |
| **Blended organic acquisition** | **$1,750/mo** | **330 reports** | **~$212 / customer** *(excl. AE closing time)* |

Adding **$1,200** blended AE/founder closing cost per signed deal gives a **fully loaded CAC ≈ $1,400–$1,800**. Against **$23,640 gross-profit LTV**, that is a **> 13:1 LTV:CAC** and **< 2-month payback**.

## Conversion Rates Needed to Be Profitable
At **$1,750/mo** acquisition cost + **$1,200** closing cost per customer, breakeven on **one customer** (`$11,827` Year-1 gross profit) requires closing just **1 customer every 6 months**. More realistically, to fund a dedicated growth engineer (**$12,000/mo** total funnel cost):
- Need **~13 new customers/year** (~1.1/month) to cover Year-1 gross profit (`13 × $11,827 = $153,750 > $144,000`).
- **Required funnel at 330 saved reports/month (3,960/year):**
  - Report → **Qualified high-savings report (`≥ $1k/mo`)**: **20%** → `66/mo`
  - High-savings report → **Call booked**: **10%** → `6.6 calls/mo`
  - Call booked → **Paying customer**: **18%** → **`1.2 customers/mo`** (14.4/yr)
  - End-to-end `report → paying customer` rate needed: **`0.36%`** (`14.4 / 3,960`).

## Path to $1M ARR in 18 Months (What Must Be True)
Using conservative blended contract size of **$25,000/year** (mixing $12k Seed and $54k Series A accounts), **$1M ARR requires 40 paying customers** net-retained at month 18 (assume ~45 signed deals with ~10% churn).

Over 18 months (**45 signed customers = 2.5 deals/month average**):
- At **18% call → close**, Meterline needs **~14 qualified calls/month**.
- At **10% high-savings report → call**, TokenTrim needs **~140 high-savings reports/month**.
- At **20% share of reports ≥ $1,000/mo savings**, TokenTrim needs **~700 saved reports/month** (~**2,800–3,500 calculations/month**, or ~100/day).

**What must be true:**
1. The `/r/[slug]` share loop produces a **K-factor ≥ 0.25** (every 4 audits trigger 1 peer audit in `#eng-infra` or X).
2. Provider pricing updates trigger **price-change alert re-engagement**, reviving inactive Seed accounts when their spend doubles.
3. Wholesale committed capacity yields **≥ 20% gross margin** so growth remains self-funding without heavy paid ads.
