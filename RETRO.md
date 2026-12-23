# Retrospective — TokenTrim by Meterline

> **Action required before submission:**
> Review and personalize all 5 answers (**150–400 words each**), especially Q1–Q4 with your own live debugging, AI-intake testing results, and honest self-ratings in Q5. Remove this notice before submitting.

---

## 1. The hardest bug you hit, and how you found it (150–400 words)
`[Write 150–400 words covering: the exact bug you hit, what you initially suspected, what you tried that didn't work, and what actually fixed it. Concrete real candidates from this project: live Gemini/Groq JSON extraction edge case, Neon DB connection/schema push issue, OG image rendering issue on Vercel, or Lighthouse mobile score fix.]`

---

## 2. A decision you reversed during the week, and what changed your mind (150–400 words)
`[Write 150–400 words covering a real reversal — e.g., initially planning a paid OpenAI gpt-4o-mini key then switching to no-card Google Gemini free tier + Groq fallback + atomic $4/day guard; or initially planning Recharts for the lever chart then switching to a zero-dependency semantic HTML/Tailwind bar chart to protect mobile Lighthouse Performance and First Load JS; or handling DeepSeek's 2 active V4 models honestly instead of padding a 3rd fictional tier.]`

---

## 3. How your intake prompt evolved (150–400 words)
`[Write 150–400 words showing ONE real user input that broke an early version of your intake prompt and exactly how you fixed it — e.g., v1.0 returning percent shares as 60 instead of 0.60, or casual model names like "GPT-4-class" failing catalog lookup until exact catalog enum injection was added to GEMINI_INTAKE_RESPONSE_SCHEMA and strict Zod validation. Include your actual live test input once you run it against Gemini!]`

---

## 4. How you used AI coding tools (150–400 words)
`[Write 150–400 words honestly disclosing: which AI coding tools you used (e.g., Antigravity / Gemini Helium), what you used them for (scaffolding Next.js, drafting Zod schemas, unit tests, doc structure), what you did NOT trust them with (official December 2026 token pricing without live verification, customer interviews, deployment secrets, live Lighthouse testing), and one concrete time the AI was wrong or caught an issue you had to fix/verify (e.g., README.md casing mismatch on Windows Git, or older memorized LLM pricing vs live official Dec 2026 rates).]`

---

## 5. Self-rating (1 to 10) with one sentence of reasoning each
- **Discipline:** `[X]/10` — `[One honest sentence tied to commit days, start timing, and BUILD_LOG.md]`
- **Code quality:** `[X]/10` — `[One honest sentence tied to strict TS, module separation, Zod schemas, and tests]`
- **Design sense:** `[X]/10` — `[One honest sentence tied to Results Dashboard polish, accessibility, and mobile Lighthouse]`
- **Problem-solving:** `[X]/10` — `[One honest sentence tied to non-double-counting math, free-tier API pivot, or bugs solved]`
- **Product thinking:** `[X]/10` — `[One honest sentence tied to GTM, unit economics, honest <$50/mo state, and customer interviews]`
