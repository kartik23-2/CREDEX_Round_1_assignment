import { getModelById, PRICING_LAST_VERIFIED } from "@/data/models";
import { getModelTier, ROUTING_EASY_SHARE } from "@/data/model-tiers";
import type { WorkloadLine } from "@/lib/schemas/workload";
import {
  calculateBaseMonthlyCost,
  calculateCachingForSlice,
  calculateIncrementalBatchForSlice,
} from "@/lib/cost-engine/pricing";
import {
  buildOneSentenceReason,
  buildTopModelOptions,
  selectCheapestEconomyModel,
  selectCheapestEligibleModel,
} from "@/lib/cost-engine/recommendations";
import {
  COST_ENGINE_VERSION,
  HIGH_SAVINGS_THRESHOLD_USD,
  LEVER_ORDER,
  LOW_SAVINGS_THRESHOLD_USD,
  METERLINE_COMMITTED_DISCOUNT,
  type LeverBreakdown,
  type LineCostResult,
  type SavingsBand,
  type WorkloadCostReport,
} from "@/lib/cost-engine/types";

/**
 * Evaluates a single workload line through the strict ordered lever pipeline:
 *   Stage 0: Current baseline (uncached on-demand list price)
 *   Stage 1: Model downgrade (cheapest eligible model for task + quality)
 *   Stage 2: Easy-request routing (only if target is still frontier or mid)
 *   Stage 3: Prompt caching (on the active post-downgrade/routing model mix)
 *   Stage 4: Batch pricing (on waitable slice, avoiding double-count w/ cache)
 *   Stage 5: Meterline committed capacity (flat 20% off optimized list spend)
 */
export function calculateLineCost(line: WorkloadLine): LineCostResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId "${line.modelId}" in workload line "${line.label}"`);
  }

  const currentQualityTier = getModelTier(line.taskType, currentModel.id);

  // Stage 0 — Current monthly baseline
  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  // Stage 1 — Model downgrade
  const cheapestEligible = selectCheapestEligibleModel(line);
  const cheapestEligibleBaseCost = calculateBaseMonthlyCost(
    cheapestEligible,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const shouldDowngrade = cheapestEligibleBaseCost < currentMonthlyCost - 1e-9;
  const targetModel = shouldDowngrade ? cheapestEligible : currentModel;
  const targetQualityTier = getModelTier(line.taskType, targetModel.id);
  const afterDowngradeCost = shouldDowngrade ? cheapestEligibleBaseCost : currentMonthlyCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Stage 2 — Routing easy traffic to cheapest economy model
  const notes: string[] = [];
  const economyCandidate = selectCheapestEconomyModel(line);
  const taskRouting = ROUTING_EASY_SHARE[line.taskType];
  const canRoute =
    targetQualityTier !== "economy" &&
    economyCandidate !== null &&
    economyCandidate.id !== targetModel.id;

  let routingSavings = 0;
  let easyShare = 0;
  let economyModelId: string | null = null;
  let economyModelName: string | null = null;
  let routingRationale =
    targetQualityTier === "economy"
      ? "Already on an economy-tier model; routing would not reduce cost."
      : "No cheaper economy-tier model available for routing.";

  const activeMix: Array<{ model: typeof targetModel; share: number }> = [
    { model: targetModel, share: 1 },
  ];

  if (canRoute && economyCandidate) {
    const economyFullCost = calculateBaseMonthlyCost(
      economyCandidate,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    if (economyFullCost < afterDowngradeCost - 1e-9) {
      easyShare = taskRouting.share;
      economyModelId = economyCandidate.id;
      economyModelName = economyCandidate.name;
      routingRationale = taskRouting.rationale;

      const routedBaseCost =
        afterDowngradeCost * (1 - easyShare) + economyFullCost * easyShare;
      routingSavings = Math.max(0, afterDowngradeCost - routedBaseCost);

      activeMix.length = 0;
      activeMix.push({ model: targetModel, share: 1 - easyShare });
      activeMix.push({ model: economyCandidate, share: easyShare });
    } else {
      routingRationale = `${economyCandidate.name} is not cheaper than ${targetModel.name} for this token ratio.`;
    }
  }

  const afterRoutingCost = Math.max(0, afterDowngradeCost - routingSavings);

  // Stage 3 — Prompt caching on the active post-downgrade, post-routing mix
  let cachingSavings = 0;
  for (const slice of activeMix) {
    const sliceRequests = line.requestsPerMonth * slice.share;
    const result = calculateCachingForSlice(
      slice.model,
      sliceRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixShare,
    );
    cachingSavings += result.savings;
    if (result.note && !notes.includes(result.note)) {
      notes.push(result.note);
    }
  }
  const afterCachingCost = Math.max(0, afterRoutingCost - cachingSavings);

  // Stage 4 — Batch pricing on the active mix (conservative non-stacking where required)
  let batchSavings = 0;
  for (const slice of activeMix) {
    const sliceRequests = line.requestsPerMonth * slice.share;
    const result = calculateIncrementalBatchForSlice(
      slice.model,
      sliceRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixShare,
      line.batchShare,
    );
    batchSavings += result.incrementalSavings;
    if (result.note && !notes.includes(result.note)) {
      notes.push(result.note);
    }
  }
  const optimizedMonthlyCost = Math.max(0, afterCachingCost - batchSavings);

  const levers: LeverBreakdown = {
    downgrade: downgradeSavings,
    routing: routingSavings,
    caching: cachingSavings,
    batch: batchSavings,
  };

  const totalMonthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const totalAnnualSavings = totalMonthlySavings * 12;
  const savingsPercent =
    currentMonthlyCost > 0 ? (totalMonthlySavings / currentMonthlyCost) * 100 : 0;

  // Stage 5 — Meterline flat 20% committed capacity strictly on post-lever list spend
  const meterlineAdditionalSavings = optimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const withMeterlineMonthlyCost = Math.max(0, optimizedMonthlyCost - meterlineAdditionalSavings);

  const topOptions = buildTopModelOptions(line, currentModel, targetModel, currentMonthlyCost);
  const reason = buildOneSentenceReason(
    currentModel,
    targetModel,
    targetQualityTier,
    line.taskType,
    levers,
    easyShare,
    economyModelName,
  );

  return {
    lineId: line.id,
    label: line.label,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    repeatedPrefixShare: line.repeatedPrefixShare,
    batchShare: line.batchShare,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    currentProviderLabel: currentModel.providerLabel,
    currentQualityTier,
    targetModelId: targetModel.id,
    targetModelName: targetModel.name,
    targetProviderLabel: targetModel.providerLabel,
    targetQualityTier,
    currentMonthlyCost,
    afterDowngradeCost,
    afterRoutingCost,
    afterCachingCost,
    optimizedMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsPercent,
    levers,
    routing: {
      applied: routingSavings > 0,
      easyShare,
      economyModelId,
      economyModelName,
      rationale: routingRationale,
    },
    meterlineAdditionalSavings,
    withMeterlineMonthlyCost,
    reason,
    notes,
    topOptions,
  };
}

export function classifySavingsBand(totalMonthlySavings: number): SavingsBand {
  if (totalMonthlySavings >= HIGH_SAVINGS_THRESHOLD_USD) return "high";
  if (totalMonthlySavings < LOW_SAVINGS_THRESHOLD_USD) return "low";
  return "standard";
}

export function calculateWorkloadReport(lines: ReadonlyArray<WorkloadLine>): WorkloadCostReport {
  const lineResults = lines.map(calculateLineCost);

  const currentMonthlyCost = lineResults.reduce((sum, r) => sum + r.currentMonthlyCost, 0);
  const optimizedMonthlyCost = lineResults.reduce((sum, r) => sum + r.optimizedMonthlyCost, 0);
  const levers: LeverBreakdown = {
    downgrade: lineResults.reduce((sum, r) => sum + r.levers.downgrade, 0),
    routing: lineResults.reduce((sum, r) => sum + r.levers.routing, 0),
    caching: lineResults.reduce((sum, r) => sum + r.levers.caching, 0),
    batch: lineResults.reduce((sum, r) => sum + r.levers.batch, 0),
  };

  const totalMonthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const totalAnnualSavings = totalMonthlySavings * 12;
  const savingsPercent =
    currentMonthlyCost > 0 ? (totalMonthlySavings / currentMonthlyCost) * 100 : 0;

  const meterlineAdditionalSavings = optimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const withMeterlineMonthlyCost = Math.max(0, optimizedMonthlyCost - meterlineAdditionalSavings);
  const withMeterlineTotalAnnualSavings = (totalMonthlySavings + meterlineAdditionalSavings) * 12;

  const savingsBand = classifySavingsBand(totalMonthlySavings);
  const isAlreadyEfficient = savingsBand === "low";

  return {
    engineVersion: COST_ENGINE_VERSION,
    pricingLastVerified: PRICING_LAST_VERIFIED,
    meterlineDiscountRate: METERLINE_COMMITTED_DISCOUNT,
    lineResults,
    currentMonthlyCost,
    optimizedMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsPercent,
    levers,
    meterlineAdditionalSavings,
    withMeterlineMonthlyCost,
    withMeterlineTotalAnnualSavings,
    savingsBand,
    isAlreadyEfficient,
    leverOrder: LEVER_ORDER,
  };
}
