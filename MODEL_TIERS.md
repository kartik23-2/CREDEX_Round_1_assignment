# Model Quality Tiers

**TokenTrim** assigns every model in `src/data/models.ts` to one of three deterministic quality tiers **per task type**:

- **`frontier`** — Eligible for *"must stay frontier"*, *"good enough is fine"*, and *"cheapest that works"*.
- **`mid`** — Eligible for *"good enough is fine"* and *"cheapest that works"*.
- **`economy`** — Eligible only for *"cheapest that works"* (and for the easy-request slice during intelligent routing).

> **Important:** Tier assignments are intentionally conservative for high-stakes tasks (`code generation`, `agentic/multi-step`) so the engine never recommends a model likely to silently break production quality.

---

## Primary Benchmark & Documentation Sources

| Benchmark / Source | Task Types Backed | URL |
| --- | --- | --- |
| **LMArena (Chatbot Arena)** | `chat`, `summarisation` | https://lmarena.ai/leaderboard |
| **SWE-bench Verified** | `code generation`, `agentic/multi-step` | https://www.swebench.com/ |
| **LiveBench** | `classification/extraction`, `RAG/Q&A`, `summarisation` | https://livebench.ai/ |
| **Berkeley Function Calling Leaderboard (BFCL)** | `agentic/multi-step`, `classification/extraction` | https://gorilla.cs.berkeley.edu/leaderboard.html |
| **OpenAI Documentation / Model Cards** | All GPT-6 family tiers | https://openai.com/api/pricing/ |
| **Anthropic Model Documentation** | All Claude 5.5 family tiers | https://platform.claude.com/docs/en/about-claude/pricing |
| **Google Gemini Developer Docs** | Gemini 4 & 3.5 Flash-Lite tiers | https://ai.google.dev/gemini-api/docs/pricing |
| **Mistral AI Docs** | Mistral Large 4 / 5 Flash / 5 Nano | https://mistral.ai/pricing/ |
| **DeepSeek V4 Technical Docs** | DeepSeek V4 Pro & V4.1 Flash | https://api-docs.deepseek.com/quick_start/pricing |
| **Together AI Model Catalog** | Meta Llama 3.1 / 3.2 / 3.3 tiers | https://www.together.ai/pricing |

---

## Tier Matrix by Task Type

### 1. `chat` (Backed by LMArena human preference Elo)
- **`frontier`**: GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, DeepSeek V4 Pro, Mistral Large 4
- **`mid`**: GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Llama 3.1 405B Instruct, Llama 3.3 70B Instruct, Mistral 5 Flash, DeepSeek V4.1 Flash
- **`economy`**: GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Mistral 5 Nano, Llama 3.1 8B Instruct Turbo, Llama 3.2 3B Instruct

### 2. `classification/extraction` (Backed by LiveBench instruction-following + BFCL structured JSON)
Structured classification/extraction saturates quickly once a model follows JSON schemas reliably.
- **`frontier`**: GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, GPT-6.2 Sol, Claude Sonnet 5.5, Mistral Large 4, DeepSeek V4 Pro
- **`mid`**: Gemini 4 Hydrogen, DeepSeek V4.1 Flash, Mistral 5 Flash, Llama 3.1 405B Instruct, Llama 3.3 70B Instruct, GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite
- **`economy`**: Mistral 5 Nano, Llama 3.1 8B Instruct Turbo, Llama 3.2 3B Instruct

### 3. `summarisation` (Backed by LMArena + LiveBench long-context/language)
- **`frontier`**: GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, Claude Sonnet 5.5, Mistral Large 4, DeepSeek V4 Pro
- **`mid`**: GPT-6.2 Sol, Gemini 4 Hydrogen, DeepSeek V4.1 Flash, Mistral 5 Flash, Llama 3.1 405B Instruct, Llama 3.3 70B Instruct
- **`economy`**: GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Mistral 5 Nano, Llama 3.1 8B Instruct Turbo, Llama 3.2 3B Instruct

### 4. `code generation` (Backed by SWE-bench Verified + LiveBench coding)
- **`frontier`**: GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, DeepSeek V4 Pro
- **`mid`**: GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4, DeepSeek V4.1 Flash, Llama 3.1 405B Instruct
- **`economy`**: GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Mistral 5 Flash, Mistral 5 Nano, Llama 3.3 70B Instruct, Llama 3.1 8B Instruct Turbo, Llama 3.2 3B Instruct

### 5. `RAG/Q&A` (Backed by LiveBench reasoning/grounding + long-context docs)
- **`frontier`**: GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, Mistral Large 4, DeepSeek V4 Pro
- **`mid`**: GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, DeepSeek V4.1 Flash, Mistral 5 Flash, Llama 3.1 405B Instruct, Llama 3.3 70B Instruct
- **`economy`**: GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Mistral 5 Nano, Llama 3.1 8B Instruct Turbo, Llama 3.2 3B Instruct

### 6. `agentic/multi-step` (Backed by SWE-bench Verified + BFCL multi-turn tool use)
Strictest bar — tool-call errors compound across steps, so we keep older/smaller open-weight models in `economy`.
- **`frontier`**: GPT-6.2 Astra, Claude Opus 5.5, Gemini 4 Carbon, DeepSeek V4 Pro
- **`mid`**: GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4
- **`economy`**: GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, DeepSeek V4.1 Flash, Mistral 5 Flash, Mistral 5 Nano, Llama 3.1 405B Instruct, Llama 3.3 70B Instruct, Llama 3.1 8B Instruct Turbo, Llama 3.2 3B Instruct

---

## Where Judgment Was Used

1. **Promoting mid-tier models to `frontier` on `classification/extraction`:** Official leaderboards show near-ceiling parity on structured extraction/labeling between frontier flagships and newer mid-tier models (`GPT-6.2 Sol`, `Claude Sonnet 5.5`). Leaving only $8/M flagships in `frontier` would force unnecessary spend for users selecting "must stay frontier".
2. **Keeping `Mistral Large 4` in `frontier` for chat/RAG/classification, but `mid` for code/agentic:** Its $0.70/$2.10 pricing makes it remarkably strong per dollar on general text and RAG, while multi-step repository debugging (SWE-bench style tasks) still favors Opus 5.5 / Astra / Carbon / DeepSeek V4 Pro based on public leaderboards.
3. **Keeping `Llama 3.1 405B / 3.3 70B` conservative on `agentic/multi-step`:** Because open-weight tool-calling stability varies significantly across hosting providers and quantization/prompt formats, we keep them in `economy` for multi-step agent loops while ranking them `mid` for chat, extraction, summarisation, and RAG.
4. **Routing split assumptions (per task type):** Easy-traffic fractions used by the routing lever (`classification/extraction` 70%, `summarisation` 45%, `RAG/Q&A` 40%, `chat` 35%, `code generation` 25%, `agentic/multi-step` 20%) are engineering estimates modeled from typical production prompt distributions, not benchmark constants — they are surfaced transparently on every report so teams can sanity-check them.
