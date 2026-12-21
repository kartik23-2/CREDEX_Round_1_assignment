export type TaskType =
  | "chat"
  | "classification/extraction"
  | "summarisation"
  | "code generation"
  | "RAG/Q&A"
  | "agentic/multi-step";

export type QualityRequirement =
  | "must stay frontier"
  | "good enough is fine"
  | "cheapest that works";

export type QualityTier = "frontier" | "mid" | "economy";

export const TASK_TYPES: ReadonlyArray<TaskType> = [
  "chat",
  "classification/extraction",
  "summarisation",
  "code generation",
  "RAG/Q&A",
  "agentic/multi-step",
];

export const QUALITY_REQUIREMENTS: ReadonlyArray<QualityRequirement> = [
  "must stay frontier",
  "good enough is fine",
  "cheapest that works",
];

/**
 * Eligible tiers for each user-selected quality requirement.
 */
export const ELIGIBLE_TIERS: Readonly<Record<QualityRequirement, ReadonlyArray<QualityTier>>> = {
  "must stay frontier": ["frontier"],
  "good enough is fine": ["frontier", "mid"],
  "cheapest that works": ["frontier", "mid", "economy"],
};

/**
 * Assumed fraction of requests that a router can safely send to an economy-tier
 * model when the primary target model is still frontier or mid-tier.
 * Documented in MODEL_TIERS.md and displayed transparently in every report.
 */
export const ROUTING_EASY_SHARE: Readonly<
  Record<TaskType, { share: number; rationale: string }>
> = {
  "classification/extraction": {
    share: 0.7,
    rationale:
      "Most labeling, sentiment, and JSON extraction requests follow clear single-step patterns that small models handle reliably.",
  },
  summarisation: {
    share: 0.45,
    rationale:
      "Short or well-structured documents summarise cleanly on economy models; long or dense briefs stay on the primary model.",
  },
  "RAG/Q&A": {
    share: 0.4,
    rationale:
      "Direct factual lookups from tight retrieved chunks work on small models; multi-hop synthesis stays on the primary model.",
  },
  chat: {
    share: 0.35,
    rationale:
      "Greetings, FAQs, and routing clarifications (~35%) rarely need frontier reasoning; nuanced support stays on the primary model.",
  },
  "code generation": {
    share: 0.25,
    rationale:
      "Boilerplate, docstrings, and simple transforms (~25%) are safe for small models; architecture and debugging stay primary.",
  },
  "agentic/multi-step": {
    share: 0.2,
    rationale:
      "Tool formatting and status-check turns (~20%) can offload safely; planning and error recovery remain on the primary model.",
  },
};

/**
 * Quality tier per model per task type, matching MODEL_TIERS.md 1:1.
 */
export const MODEL_TIERS: Readonly<Record<TaskType, Readonly<Record<string, QualityTier>>>> = {
  chat: {
    "gpt-6.2-astra": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "deepseek-v4-pro": "frontier",
    "mistral-large-4": "frontier",
    "gpt-6.2-sol": "mid",
    "claude-sonnet-5-5": "mid",
    "gemini-4-hydrogen": "mid",
    "llama-3.1-405b-instruct": "mid",
    "llama-3.3-70b-instruct": "mid",
    "mistral-5-flash": "mid",
    "deepseek-flash": "mid",
    "gpt-6-luna": "economy",
    "claude-haiku-5-5": "economy",
    "gemini-3.5-flash-lite": "economy",
    "mistral-5-nano": "economy",
    "llama-3.1-8b-instruct-turbo": "economy",
    "llama-3.2-3b-instruct": "economy",
  },
  "classification/extraction": {
    "gpt-6.2-astra": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "frontier",
    "claude-sonnet-5-5": "frontier",
    "mistral-large-4": "frontier",
    "deepseek-v4-pro": "frontier",
    "gemini-4-hydrogen": "mid",
    "deepseek-flash": "mid",
    "mistral-5-flash": "mid",
    "llama-3.1-405b-instruct": "mid",
    "llama-3.3-70b-instruct": "mid",
    "gpt-6-luna": "mid",
    "claude-haiku-5-5": "mid",
    "gemini-3.5-flash-lite": "mid",
    "mistral-5-nano": "economy",
    "llama-3.1-8b-instruct-turbo": "economy",
    "llama-3.2-3b-instruct": "economy",
  },
  summarisation: {
    "gpt-6.2-astra": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "claude-sonnet-5-5": "frontier",
    "mistral-large-4": "frontier",
    "deepseek-v4-pro": "frontier",
    "gpt-6.2-sol": "mid",
    "gemini-4-hydrogen": "mid",
    "deepseek-flash": "mid",
    "mistral-5-flash": "mid",
    "llama-3.1-405b-instruct": "mid",
    "llama-3.3-70b-instruct": "mid",
    "gpt-6-luna": "economy",
    "claude-haiku-5-5": "economy",
    "gemini-3.5-flash-lite": "economy",
    "mistral-5-nano": "economy",
    "llama-3.1-8b-instruct-turbo": "economy",
    "llama-3.2-3b-instruct": "economy",
  },
  "code generation": {
    "gpt-6.2-astra": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "deepseek-v4-pro": "frontier",
    "gpt-6.2-sol": "mid",
    "claude-sonnet-5-5": "mid",
    "gemini-4-hydrogen": "mid",
    "mistral-large-4": "mid",
    "deepseek-flash": "mid",
    "llama-3.1-405b-instruct": "mid",
    "gpt-6-luna": "economy",
    "claude-haiku-5-5": "economy",
    "gemini-3.5-flash-lite": "economy",
    "mistral-5-flash": "economy",
    "mistral-5-nano": "economy",
    "llama-3.3-70b-instruct": "economy",
    "llama-3.1-8b-instruct-turbo": "economy",
    "llama-3.2-3b-instruct": "economy",
  },
  "RAG/Q&A": {
    "gpt-6.2-astra": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "mistral-large-4": "frontier",
    "deepseek-v4-pro": "frontier",
    "gpt-6.2-sol": "mid",
    "claude-sonnet-5-5": "mid",
    "gemini-4-hydrogen": "mid",
    "deepseek-flash": "mid",
    "mistral-5-flash": "mid",
    "llama-3.1-405b-instruct": "mid",
    "llama-3.3-70b-instruct": "mid",
    "gpt-6-luna": "economy",
    "claude-haiku-5-5": "economy",
    "gemini-3.5-flash-lite": "economy",
    "mistral-5-nano": "economy",
    "llama-3.1-8b-instruct-turbo": "economy",
    "llama-3.2-3b-instruct": "economy",
  },
  "agentic/multi-step": {
    "gpt-6.2-astra": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "deepseek-v4-pro": "frontier",
    "gpt-6.2-sol": "mid",
    "claude-sonnet-5-5": "mid",
    "gemini-4-hydrogen": "mid",
    "mistral-large-4": "mid",
    "gpt-6-luna": "economy",
    "claude-haiku-5-5": "economy",
    "gemini-3.5-flash-lite": "economy",
    "deepseek-flash": "economy",
    "mistral-5-flash": "economy",
    "mistral-5-nano": "economy",
    "llama-3.1-405b-instruct": "economy",
    "llama-3.3-70b-instruct": "economy",
    "llama-3.1-8b-instruct-turbo": "economy",
    "llama-3.2-3b-instruct": "economy",
  },
};

export function getModelTier(taskType: TaskType, modelId: string): QualityTier {
  return MODEL_TIERS[taskType][modelId] ?? "economy";
}

export function isModelEligible(
  taskType: TaskType,
  modelId: string,
  requirement: QualityRequirement,
): boolean {
  const tier = getModelTier(taskType, modelId);
  return ELIGIBLE_TIERS[requirement].includes(tier);
}
