import { MODELS, type ModelPricing } from "@/data/models";
import { getModelTier, isModelEligible, type QualityTier } from "@/data/model-tiers";
import type { WorkloadLine } from "@/lib/schemas/workload";
import {
  calculateBaseMonthlyCost,
  calculateIncrementalBatchForSlice,
} from "@/lib/cost-engine/pricing";
import type { LeverBreakdown, ModelOptionSummary } from "@/lib/cost-engine/types";

const TIER_RANK: Readonly<Record<QualityTier, number>> = {
  frontier: 3,
  mid: 2,
  economy: 1,
};

export function selectCheapestEligibleModel(
  line: WorkloadLine,
): ModelPricing {
  const candidates = MODELS.filter((model) =>
    isModelEligible(line.taskType, model.id, line.qualityRequirement),
  );

  candidates.sort((a, b) => {
    const costA = calculateBaseMonthlyCost(
      a,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    const costB = calculateBaseMonthlyCost(
      b,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    if (Math.abs(costA - costB) > 1e-9) return costA - costB;

    const tierDiff =
      TIER_RANK[getModelTier(line.taskType, b.id)] -
      TIER_RANK[getModelTier(line.taskType, a.id)];
    if (tierDiff !== 0) return tierDiff;

    return a.id.localeCompare(b.id);
  });

  const best = candidates[0];
  if (!best) {
    throw new Error(`No eligible model found for task "${line.taskType}" and requirement "${line.qualityRequirement}"`);
  }
  return best;
}

export function selectCheapestEconomyModel(line: WorkloadLine): ModelPricing | null {
  const economyModels = MODELS.filter((model) => getModelTier(line.taskType, model.id) === "economy");
  if (economyModels.length === 0) return null;

  economyModels.sort((a, b) => {
    const costA = calculateBaseMonthlyCost(
      a,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    const costB = calculateBaseMonthlyCost(
      b,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    if (Math.abs(costA - costB) > 1e-9) return costA - costB;
    return a.id.localeCompare(b.id);
  });

  return economyModels[0] ?? null;
}

function buildTradeOff(
  model: ModelPricing,
  qualityTier: QualityTier,
  currentTier: QualityTier,
  isCurrent: boolean,
  isRecommended: boolean,
): string {
  if (isCurrent && isRecommended) {
    return "Already the lowest-cost eligible choice at your quality requirement.";
  }
  if (isCurrent) {
    return `Your current baseline (${qualityTier} tier for this task).`;
  }

  const tierNote =
    qualityTier === currentTier
      ? `Same ${qualityTier} tier`
      : TIER_RANK[qualityTier] > TIER_RANK[currentTier]
        ? `Higher ${qualityTier} tier`
        : `Steps down to ${qualityTier} tier`;

  const featureParts: string[] = [];
  if (model.caching) featureParts.push("caching");
  if (model.batchDiscount > 0) featureParts.push("24h batch");
  const leverText =
    featureParts.length > 0 ? `supports ${featureParts.join(" + ")}` : "no modeled cache/batch discount";

  return `${tierNote}; ${leverText} on ${model.providerLabel}.`;
}

export function buildTopModelOptions(
  line: WorkloadLine,
  currentModel: ModelPricing,
  targetModel: ModelPricing,
  currentMonthlyCost: number,
): ModelOptionSummary[] {
  const currentTier = getModelTier(line.taskType, currentModel.id);

  const scored = MODELS.filter((model) =>
    isModelEligible(line.taskType, model.id, line.qualityRequirement),
  ).map((model) => {
    const qualityTier = getModelTier(line.taskType, model.id);
    const baseMonthlyCost = calculateBaseMonthlyCost(
      model,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    const optimizedMonthlyCost = calculateIncrementalBatchForSlice(
      model,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixShare,
      line.batchShare,
    ).finalCost;

    const isCurrent = model.id === currentModel.id;
    const isRecommended = model.id === targetModel.id;

    return {
      modelId: model.id,
      modelName: model.name,
      providerLabel: model.providerLabel,
      sizeTier: model.sizeTier,
      qualityTier,
      baseMonthlyCost,
      optimizedMonthlyCost,
      deltaVsCurrent: optimizedMonthlyCost - currentMonthlyCost,
      isCurrent,
      isRecommended,
      supportsCaching: model.caching !== null,
      batchDiscount: model.batchDiscount,
      tradeOff: buildTradeOff(model, qualityTier, currentTier, isCurrent, isRecommended),
      sourceUrl: model.sourceUrl,
    };
  });

  scored.sort((a, b) => {
    if (a.isRecommended !== b.isRecommended) return a.isRecommended ? -1 : 1;
    if (Math.abs(a.optimizedMonthlyCost - b.optimizedMonthlyCost) > 1e-6) {
      return a.optimizedMonthlyCost - b.optimizedMonthlyCost;
    }
    return a.modelId.localeCompare(b.modelId);
  });

  return scored.slice(0, 3);
}

export function buildOneSentenceReason(
  currentModel: ModelPricing,
  targetModel: ModelPricing,
  targetTier: QualityTier,
  taskType: WorkloadLine["taskType"],
  levers: LeverBreakdown,
  routingEasyShare: number,
  economyModelName: string | null,
): string {
  const activeLevers: string[] = [];
  if (levers.downgrade > 0.5) {
    activeLevers.push(`switching to ${targetModel.name} (${targetTier} tier for ${taskType})`);
  }
  if (levers.routing > 0.5 && economyModelName) {
    activeLevers.push(
      `routing ~${Math.round(routingEasyShare * 100)}% of easy calls to ${economyModelName}`,
    );
  }
  if (levers.caching > 0.5) {
    activeLevers.push("enabling prompt caching on the repeated prefix");
  }
  if (levers.batch > 0.5) {
    activeLevers.push("moving waitable volume to 24h Batch API");
  }

  if (activeLevers.length === 0) {
    return `${currentModel.name} is already the most cost-effective eligible setup for your ${taskType} workload with no meaningful untapped discounts.`;
  }

  if (activeLevers.length === 1) {
    return `You save most by ${activeLevers[0]}.`;
  }

  const last = activeLevers.pop();
  return `You capture savings by ${activeLevers.join(", ")}, and ${last}.`;
}
