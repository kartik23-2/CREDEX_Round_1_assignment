import type { ModelPricing } from "@/data/models";

const ONE_MILLION = 1_000_000;

export function calculateBaseMonthlyCost(
  model: ModelPricing,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const inputTokens = requestsPerMonth * avgInputTokens;
  const outputTokens = requestsPerMonth * avgOutputTokens;
  return (inputTokens / ONE_MILLION) * model.inputPerM + (outputTokens / ONE_MILLION) * model.outputPerM;
}

export interface CachingCalcResult {
  savings: number;
  effectiveCost: number;
  applied: boolean;
  note: string | null;
}

/**
 * Computes monthly prompt-caching savings using the model's real provider
 * cache write/read rates, minimum prefix threshold, and assumed hit rate.
 * Never returns negative savings.
 */
export function calculateCachingForSlice(
  model: ModelPricing,
  requestsInSlice: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixShare: number,
): CachingCalcResult {
  const baseCost = calculateBaseMonthlyCost(model, requestsInSlice, avgInputTokens, avgOutputTokens);
  const clampedPrefix = Math.min(1, Math.max(0, repeatedPrefixShare));

  if (requestsInSlice <= 0 || clampedPrefix === 0) {
    return { savings: 0, effectiveCost: baseCost, applied: false, note: null };
  }

  if (!model.caching) {
    return {
      savings: 0,
      effectiveCost: baseCost,
      applied: false,
      note: `${model.name} has no modeled prompt-caching discount on ${model.providerLabel}.`,
    };
  }

  const cachedPrefixTokens = avgInputTokens * clampedPrefix;
  if (cachedPrefixTokens < model.caching.minPrefixTokens) {
    return {
      savings: 0,
      effectiveCost: baseCost,
      applied: false,
      note: `Repeated prefix (~${Math.round(cachedPrefixTokens)} tok) is below ${model.name}'s ${model.caching.minPrefixTokens}-token caching minimum.`,
    };
  }

  const hitRate = model.caching.assumedHitRate;
  const blendedCachedRatePerM =
    hitRate * model.caching.readPerM + (1 - hitRate) * model.caching.writePerM;

  if (blendedCachedRatePerM >= model.inputPerM) {
    return {
      savings: 0,
      effectiveCost: baseCost,
      applied: false,
      note: `Cache write overhead on ${model.name} cancels out read savings at the assumed ${Math.round(hitRate * 100)}% hit rate.`,
    };
  }

  const totalCachedPrefixTokens = requestsInSlice * cachedPrefixTokens;
  const savings = (totalCachedPrefixTokens / ONE_MILLION) * (model.inputPerM - blendedCachedRatePerM);

  return {
    savings: Math.max(0, savings),
    effectiveCost: Math.max(0, baseCost - savings),
    applied: savings > 0,
    note: model.caching.note,
  };
}

export interface BatchCalcResult {
  incrementalSavings: number;
  finalCost: number;
  applied: boolean;
  note: string | null;
}

/**
 * Computes incremental 24h Batch API savings strictly AFTER caching.
 * - Providers that allow stacking (e.g. Anthropic): batch discount applies on top
 *   of the post-cache cost of the batched slice.
 * - Providers modeled as non-stacking (OpenAI, Google, Mistral, Together AI):
 *   batched tokens get whichever single discount is larger (batch vs cache),
 *   preventing illegal double-counting.
 */
export function calculateIncrementalBatchForSlice(
  model: ModelPricing,
  requestsInSlice: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixShare: number,
  batchShare: number,
): BatchCalcResult {
  const cachingResult = calculateCachingForSlice(
    model,
    requestsInSlice,
    avgInputTokens,
    avgOutputTokens,
    repeatedPrefixShare,
  );
  const clampedBatch = Math.min(1, Math.max(0, batchShare));

  if (requestsInSlice <= 0 || clampedBatch === 0) {
    return {
      incrementalSavings: 0,
      finalCost: cachingResult.effectiveCost,
      applied: false,
      note: null,
    };
  }

  if (model.batchDiscount <= 0) {
    return {
      incrementalSavings: 0,
      finalCost: cachingResult.effectiveCost,
      applied: false,
      note: model.note ?? `${model.providerLabel} does not offer a 24-hour Batch API discount.`,
    };
  }

  const batchRequests = requestsInSlice * clampedBatch;
  const batchBaseCost = calculateBaseMonthlyCost(model, batchRequests, avgInputTokens, avgOutputTokens);
  const batchCachingCost = calculateCachingForSlice(
    model,
    batchRequests,
    avgInputTokens,
    avgOutputTokens,
    repeatedPrefixShare,
  ).effectiveCost;

  let batchFinalCost: number;
  let note: string | null = null;

  if (model.batchStacksWithCache) {
    batchFinalCost = batchCachingCost * (1 - model.batchDiscount);
    note = `${Math.round(model.batchDiscount * 100)}% Batch API discount stacked on cached rates (best-effort cache hits).`;
  } else {
    const batchOnlyCost = batchBaseCost * (1 - model.batchDiscount);
    batchFinalCost = Math.min(batchOnlyCost, batchCachingCost);
    note = `${Math.round(model.batchDiscount * 100)}% Batch API discount applied to waitable traffic without double-counting caching.`;
  }

  const incrementalSavings = Math.max(0, batchCachingCost - batchFinalCost);

  return {
    incrementalSavings,
    finalCost: Math.max(0, cachingResult.effectiveCost - incrementalSavings),
    applied: incrementalSavings > 0,
    note,
  };
}
