export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together";

export type ModelSizeTier = "flagship" | "mid" | "small";

export interface ModelPricing {
  /** Unique internal identifier matching PRICING_SOURCES.md */
  id: string;
  provider: ProviderId;
  providerLabel: string;
  name: string;
  sizeTier: ModelSizeTier;
  /** Standard uncached input USD per 1M tokens */
  inputPerM: number;
  /** Standard output USD per 1M tokens */
  outputPerM: number;
  /** Prompt caching terms (null if unsupported or conservatively unmodeled) */
  caching: {
    writePerM: number;
    readPerM: number;
    /** Minimum shared prefix tokens required for caching to trigger */
    minPrefixTokens: number;
    /** Assumed steady-state read hit rate on repeated prefix (0..1) */
    assumedHitRate: number;
    /** Short transparent note shown in UI */
    note: string;
  } | null;
  /** Async 24-hour batch discount (0 = no batch API) */
  batchDiscount: number;
  /** Whether provider explicitly documents batch + prompt caching stacking */
  batchStacksWithCache: boolean;
  /** Official pricing URL checked on PRICING_LAST_VERIFIED */
  sourceUrl: string;
  /** Optional caveat displayed in tooltips/breakdowns */
  note?: string;
}

export const PRICING_LAST_VERIFIED = "2026-12-21";

export const PROVIDERS: ReadonlyArray<{ id: ProviderId; label: string; isOpenWeight?: boolean }> = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google (Gemini)" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "together", label: "Together AI (Llama)", isOpenWeight: true },
];

/**
 * Published per-1M-token pricing verified on 2026-12-21.
 * Every number traces 1:1 to PRICING_SOURCES.md.
 */
export const MODELS: ReadonlyArray<ModelPricing> = [
  // ── OpenAI ────────────────────────────────────────────────────────────────
  {
    id: "gpt-6.2-astra",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6.2 Astra",
    sizeTier: "flagship",
    inputPerM: 8.0,
    outputPerM: 40.0,
    caching: {
      writePerM: 10.0,
      readPerM: 0.4,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "30-min TTL write (1.25×) / read (0.05×)",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://openai.com/api/pricing/",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6.2 Sol",
    sizeTier: "mid",
    inputPerM: 2.0,
    outputPerM: 10.0,
    caching: {
      writePerM: 2.5,
      readPerM: 0.1,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "30-min TTL write (1.25×) / read (0.05×)",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://openai.com/api/pricing/",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    providerLabel: "OpenAI",
    name: "GPT-6 Luna",
    sizeTier: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    caching: {
      writePerM: 0.125,
      readPerM: 0.01,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "30-min TTL write (1.25×) / read (0.10×)",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://openai.com/api/pricing/",
  },

  // ── Anthropic ─────────────────────────────────────────────────────────────
  {
    id: "claude-opus-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Opus 5.5",
    sizeTier: "flagship",
    inputPerM: 4.0,
    outputPerM: 20.0,
    caching: {
      writePerM: 5.0,
      readPerM: 0.2,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "5-min TTL write (1.25×) / read (0.05×); stacks with Batch API",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Sonnet 5.5",
    sizeTier: "mid",
    inputPerM: 2.0,
    outputPerM: 10.0,
    caching: {
      writePerM: 2.5,
      readPerM: 0.1,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "5-min TTL write (1.25×) / read (0.05×); stacks with Batch API",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    name: "Claude Haiku 5.5",
    sizeTier: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    caching: {
      writePerM: 0.125,
      readPerM: 0.01,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "≤100k ctx rate; 5-min TTL write (1.25×) / read (0.10×); stacks with Batch",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    note: "Standard ≤100k context pricing ($0.50/$2.50 above 100k tokens).",
  },

  // ── Google (Gemini) ───────────────────────────────────────────────────────
  {
    id: "gemini-4-carbon",
    provider: "google",
    providerLabel: "Google (Gemini)",
    name: "Gemini 4 Carbon",
    sizeTier: "flagship",
    inputPerM: 4.0,
    outputPerM: 20.0,
    caching: {
      writePerM: 4.0,
      readPerM: 0.2,
      minPrefixTokens: 4096,
      assumedHitRate: 0.85,
      note: "Implicit caching (≥4,096 prefix tokens), 95% read discount",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    note: "Cache write surcharge of 1.25× scheduled by Google for 2027-01-12.",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    providerLabel: "Google (Gemini)",
    name: "Gemini 4 Hydrogen",
    sizeTier: "mid",
    inputPerM: 1.5,
    outputPerM: 7.5,
    caching: {
      writePerM: 1.5,
      readPerM: 0.075,
      minPrefixTokens: 4096,
      assumedHitRate: 0.85,
      note: "Implicit caching (≥4,096 prefix tokens), 95% read discount",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    providerLabel: "Google (Gemini)",
    name: "Gemini 3.5 Flash-Lite",
    sizeTier: "small",
    inputPerM: 0.3,
    outputPerM: 2.5,
    caching: {
      writePerM: 0.3,
      readPerM: 0.03,
      minPrefixTokens: 1024,
      assumedHitRate: 0.9,
      note: "Context cache read 90% off (storage fee $1/1M tok/hr excluded)",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // ── Mistral ───────────────────────────────────────────────────────────────
  {
    id: "mistral-large-4",
    provider: "mistral",
    providerLabel: "Mistral",
    name: "Mistral Large 4",
    sizeTier: "flagship",
    inputPerM: 0.7,
    outputPerM: 2.1,
    caching: {
      writePerM: 0.7,
      readPerM: 0.07,
      minPrefixTokens: 64,
      assumedHitRate: 0.85,
      note: "prompt_cache_key prefix caching, 64-token blocks, 90% read discount",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://mistral.ai/pricing/",
  },
  {
    id: "mistral-5-flash",
    provider: "mistral",
    providerLabel: "Mistral",
    name: "Mistral 5 Flash",
    sizeTier: "mid",
    inputPerM: 0.21,
    outputPerM: 0.6,
    caching: {
      writePerM: 0.21,
      readPerM: 0.025,
      minPrefixTokens: 64,
      assumedHitRate: 0.85,
      note: "prompt_cache_key prefix caching, 64-token blocks",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://mistral.ai/pricing/",
  },
  {
    id: "mistral-5-nano",
    provider: "mistral",
    providerLabel: "Mistral",
    name: "Mistral 5 Nano",
    sizeTier: "small",
    inputPerM: 0.105,
    outputPerM: 0.3,
    caching: {
      writePerM: 0.105,
      readPerM: 0.0125,
      minPrefixTokens: 64,
      assumedHitRate: 0.85,
      note: "prompt_cache_key prefix caching, 64-token blocks",
    },
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://mistral.ai/pricing/",
  },

  // ── DeepSeek ──────────────────────────────────────────────────────────────
  // DeepSeek unified chat + reasoning into two V4 API endpoints. We use peak
  // list pricing conservatively so baseline cost estimates never over-promise.
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    name: "DeepSeek V4 Pro",
    sizeTier: "flagship",
    inputPerM: 1.32,
    outputPerM: 3.96,
    caching: {
      writePerM: 1.32,
      readPerM: 0.044,
      minPrefixTokens: 64,
      assumedHitRate: 0.85,
      note: "Automatic context cache (peak hit rate $0.044/1M)",
    },
    batchDiscount: 0,
    batchStacksWithCache: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    note: "Peak-hour list rate; DeepSeek offers 50% lower off-peak pricing instead of a 24h Batch API.",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    name: "DeepSeek V4.1 Flash",
    sizeTier: "small",
    inputPerM: 0.3,
    outputPerM: 1.2,
    caching: {
      writePerM: 0.3,
      readPerM: 0.006,
      minPrefixTokens: 64,
      assumedHitRate: 0.85,
      note: "Automatic context cache (peak hit rate $0.006/1M)",
    },
    batchDiscount: 0,
    batchStacksWithCache: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    note: "Peak-hour list rate; off-peak window is 50% lower ($0.15/$0.60).",
  },

  // ── Together AI (Hosted Open-Weight — Meta Llama) ─────────────────────────
  {
    id: "llama-3.1-405b-instruct",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    name: "Llama 3.1 405B Instruct",
    sizeTier: "flagship",
    inputPerM: 3.5,
    outputPerM: 3.5,
    caching: null,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://www.together.ai/pricing",
  },
  {
    id: "llama-3.3-70b-instruct",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    name: "Llama 3.3 70B Instruct",
    sizeTier: "mid",
    inputPerM: 0.88,
    outputPerM: 0.88,
    caching: null,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://www.together.ai/pricing",
  },
  {
    id: "llama-3.1-8b-instruct-turbo",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    name: "Llama 3.1 8B Instruct Turbo",
    sizeTier: "small",
    inputPerM: 0.18,
    outputPerM: 0.18,
    caching: null,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://www.together.ai/pricing",
  },
  {
    id: "llama-3.2-3b-instruct",
    provider: "together",
    providerLabel: "Together AI (Llama)",
    name: "Llama 3.2 3B Instruct",
    sizeTier: "small",
    inputPerM: 0.06,
    outputPerM: 0.06,
    caching: null,
    batchDiscount: 0.5,
    batchStacksWithCache: false,
    sourceUrl: "https://www.together.ai/pricing",
  },
];

export const MODEL_BY_ID: Readonly<Record<string, ModelPricing>> = Object.fromEntries(
  MODELS.map((m) => [m.id, m]),
);

export function getModelById(id: string): ModelPricing | undefined {
  return MODEL_BY_ID[id];
}

export function getModelsByProvider(provider: ProviderId): ModelPricing[] {
  return MODELS.filter((m) => m.provider === provider);
}
