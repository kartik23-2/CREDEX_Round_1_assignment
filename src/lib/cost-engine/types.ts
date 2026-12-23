import type { ModelPricing } from "@/data/models";
import type { QualityTier } from "@/data/model-tiers";
import type { WorkloadLine } from "@/lib/schemas/workload";

export const COST_ENGINE_VERSION = "1.0.0";
export const METERLINE_COMMITTED_DISCOUNT = 0.2;
export const HIGH_SAVINGS_THRESHOLD_USD = 1000;
export const LOW_SAVINGS_THRESHOLD_USD = 50;

export type LeverKey = "downgrade" | "routing" | "caching" | "batch";

export const LEVER_ORDER: ReadonlyArray<{
  key: LeverKey;
  label: string;
  why: string;
}> = [
  {
    key: "downgrade",
    label: "Model downgrade",
    why: "Applied first because switching models changes the base token price for every downstream lever.",
  },
  {
    key: "routing",
    label: "Easy-request routing",
    why: "Applied second on the post-downgrade target model so routing never double-counts a model swap.",
  },
  {
    key: "caching",
    label: "Prompt caching",
    why: "Applied third using each remaining model's real cache write/read rates and minimum prefix threshold.",
  },
  {
    key: "batch",
    label: "24h batch pricing",
    why: "Applied last on the waitable slice; only stacks with caching on providers that allow it (Anthropic).",
  },
];

export interface ModelOptionSummary {
  modelId: string;
  modelName: string;
  providerLabel: string;
  sizeTier: ModelPricing["sizeTier"];
  qualityTier: QualityTier;
  baseMonthlyCost: number;
  optimizedMonthlyCost: number;
  deltaVsCurrent: number;
  isCurrent: boolean;
  isRecommended: boolean;
  supportsCaching: boolean;
  batchDiscount: number;
  tradeOff: string;
  sourceUrl: string;
}

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
}

export interface RoutingDetail {
  applied: boolean;
  easyShare: number;
  economyModelId: string | null;
  economyModelName: string | null;
  rationale: string;
}

export interface LineCostResult {
  lineId: string;
  label: string;
  taskType: WorkloadLine["taskType"];
  qualityRequirement: WorkloadLine["qualityRequirement"];
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  repeatedPrefixShare: number;
  batchShare: number;
  currentModelId: string;
  currentModelName: string;
  currentProviderLabel: string;
  currentQualityTier: QualityTier;
  targetModelId: string;
  targetModelName: string;
  targetProviderLabel: string;
  targetQualityTier: QualityTier;
  currentMonthlyCost: number;
  afterDowngradeCost: number;
  afterRoutingCost: number;
  afterCachingCost: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPercent: number;
  levers: LeverBreakdown;
  routing: RoutingDetail;
  meterlineAdditionalSavings: number;
  withMeterlineMonthlyCost: number;
  reason: string;
  notes: string[];
  topOptions: ModelOptionSummary[];
}

export type SavingsBand = "high" | "standard" | "low";

export interface WorkloadCostReport {
  engineVersion: string;
  pricingLastVerified: string;
  meterlineDiscountRate: number;
  lineResults: LineCostResult[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPercent: number;
  levers: LeverBreakdown;
  meterlineAdditionalSavings: number;
  withMeterlineMonthlyCost: number;
  withMeterlineTotalAnnualSavings: number;
  savingsBand: SavingsBand;
  isAlreadyEfficient: boolean;
  leverOrder: typeof LEVER_ORDER;
}
