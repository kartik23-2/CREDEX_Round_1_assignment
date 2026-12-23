import { describe, expect, it } from "vitest";

import { getModelById } from "@/data/models";
import {
  calculateBaseMonthlyCost,
  calculateCachingForSlice,
  calculateIncrementalBatchForSlice,
  calculateLineCost,
  calculateWorkloadReport,
  classifySavingsBand,
} from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/schemas/workload";

const baseLine: WorkloadLine = {
  id: "line-1",
  label: "Support chatbot",
  modelId: "gpt-6.2-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 4_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0.6,
  batchShare: 0,
};

describe("Deterministic cost engine", () => {
  it("calculates exact baseline monthly cost from published per-1M prices", () => {
    const astra = getModelById("gpt-6.2-astra")!;
    // 40k * 4,000 = 160M input tokens * $8.00 = $1,280
    // 40k * 500 = 20M output tokens * $40.00 = $800
    // Total = $2,080
    const cost = calculateBaseMonthlyCost(astra, 40_000, 4_000, 500);
    expect(cost).toBeCloseTo(2_080, 6);
  });

  it("proves levers never double-count and sum identically to total savings", () => {
    const heavyLine: WorkloadLine = {
      ...baseLine,
      requestsPerMonth: 100_000,
      avgInputTokens: 8_000,
      avgOutputTokens: 600,
      taskType: "chat",
      qualityRequirement: "must stay frontier",
      repeatedPrefixShare: 0.7,
      batchShare: 0.5,
    };

    const result = calculateLineCost(heavyLine);
    const leverSum =
      result.levers.downgrade +
      result.levers.routing +
      result.levers.caching +
      result.levers.batch;

    expect(result.currentMonthlyCost - result.optimizedMonthlyCost).toBeCloseTo(leverSum, 6);
    expect(result.afterDowngradeCost).toBeCloseTo(
      result.currentMonthlyCost - result.levers.downgrade,
      6,
    );
    expect(result.afterRoutingCost).toBeCloseTo(
      result.afterDowngradeCost - result.levers.routing,
      6,
    );
    expect(result.afterCachingCost).toBeCloseTo(
      result.afterRoutingCost - result.levers.caching,
      6,
    );
    expect(result.optimizedMonthlyCost).toBeCloseTo(
      result.afterCachingCost - result.levers.batch,
      6,
    );
    // Caching must NOT be calculated on the replaced gpt-6.2-astra price
    const astraOnlyCaching = calculateCachingForSlice(
      getModelById("gpt-6.2-astra")!,
      heavyLine.requestsPerMonth,
      heavyLine.avgInputTokens,
      heavyLine.avgOutputTokens,
      heavyLine.repeatedPrefixShare,
    ).savings;
    expect(result.levers.caching).toBeLessThan(astraOnlyCaching);
  });

  it("respects quality requirement when downgrading models", () => {
    const frontierLine = calculateLineCost({
      ...baseLine,
      taskType: "code generation",
      qualityRequirement: "must stay frontier",
    });
    expect(frontierLine.targetQualityTier).toBe("frontier");

    const midLine = calculateLineCost({
      ...baseLine,
      taskType: "code generation",
      qualityRequirement: "good enough is fine",
    });
    expect(["frontier", "mid"]).toContain(midLine.targetQualityTier);
    expect(midLine.afterDowngradeCost).toBeLessThanOrEqual(frontierLine.afterDowngradeCost);

    const economyLine = calculateLineCost({
      ...baseLine,
      taskType: "code generation",
      qualityRequirement: "cheapest that works",
    });
    expect(economyLine.afterDowngradeCost).toBeLessThanOrEqual(midLine.afterDowngradeCost);
  });

  it("returns zero caching savings when prefix is below provider minimum tokens", () => {
    const geminiCarbon = getModelById("gemini-4-carbon")!; // minPrefixTokens: 4096
    const result = calculateCachingForSlice(geminiCarbon, 50_000, 3_000, 200, 0.5); // 1,500 tok prefix
    expect(result.applied).toBe(false);
    expect(result.savings).toBe(0);
    expect(result.note).toContain("4096");
  });

  it("returns zero caching savings for providers without modeled caching", () => {
    const llama70b = getModelById("llama-3.3-70b-instruct")!;
    const result = calculateCachingForSlice(llama70b, 50_000, 4_000, 300, 0.8);
    expect(result.applied).toBe(false);
    expect(result.savings).toBe(0);
  });

  it("stacks batch and caching on Anthropic but avoids stacking on OpenAI", () => {
    const opus = getModelById("claude-opus-5-5")!;
    const astra = getModelById("gpt-6.2-astra")!;

    const anthropicBatch = calculateIncrementalBatchForSlice(
      opus,
      100_000,
      5_000,
      500,
      0.7,
      1.0,
    );
    const anthropicCaching = calculateCachingForSlice(opus, 100_000, 5_000, 500, 0.7);
    expect(anthropicBatch.finalCost).toBeCloseTo(anthropicCaching.effectiveCost * 0.5, 6);

    const openAiBatch = calculateIncrementalBatchForSlice(
      astra,
      100_000,
      5_000,
      500,
      0.7,
      1.0,
    );
    const openAiCaching = calculateCachingForSlice(astra, 100_000, 5_000, 500, 0.7);
    const openAiBatchOnly = calculateBaseMonthlyCost(astra, 100_000, 5_000, 500) * 0.5;
    expect(openAiBatch.finalCost).toBeCloseTo(
      Math.min(openAiBatchOnly, openAiCaching.effectiveCost),
      6,
    );
  });

  it("returns zero batch savings for DeepSeek (no 24h Batch API)", () => {
    const deepseek = getModelById("deepseek-v4-pro")!;
    const batch = calculateIncrementalBatchForSlice(deepseek, 50_000, 2_000, 400, 0, 1.0);
    expect(batch.applied).toBe(false);
    expect(batch.incrementalSavings).toBe(0);
  });

  it("skips routing when the target model is already economy tier", () => {
    const result = calculateLineCost({
      ...baseLine,
      modelId: "llama-3.2-3b-instruct",
      taskType: "chat",
      qualityRequirement: "cheapest that works",
      repeatedPrefixShare: 0,
      batchShare: 0,
    });
    expect(result.targetQualityTier).toBe("economy");
    expect(result.routing.applied).toBe(false);
    expect(result.levers.routing).toBe(0);
  });

  it("applies routing to easy traffic when target stays frontier or mid", () => {
    const result = calculateLineCost({
      ...baseLine,
      modelId: "claude-opus-5-5",
      taskType: "classification/extraction",
      qualityRequirement: "must stay frontier",
      repeatedPrefixShare: 0,
      batchShare: 0,
    });
    expect(result.routing.applied).toBe(true);
    expect(result.routing.easyShare).toBe(0.7);
    expect(result.levers.routing).toBeGreaterThan(0);
  });

  it("applies Meterline 20% committed discount strictly on post-lever spend", () => {
    const report = calculateWorkloadReport([baseLine]);
    expect(report.meterlineAdditionalSavings).toBeCloseTo(
      report.optimizedMonthlyCost * 0.2,
      6,
    );
    expect(report.withMeterlineMonthlyCost).toBeCloseTo(
      report.optimizedMonthlyCost * 0.8,
      6,
    );
    expect(report.meterlineAdditionalSavings).toBeLessThan(report.currentMonthlyCost * 0.2);
  });

  it("returns up to 3 unique top model options with the recommended model first", () => {
    const result = calculateLineCost(baseLine);
    expect(result.topOptions.length).toBe(3);
    expect(result.topOptions[0]?.isRecommended).toBe(true);
    const ids = new Set(result.topOptions.map((o) => o.modelId));
    expect(ids.size).toBe(3);
  });

  it("classifies high (>= $1,000/mo), standard, and low (< $50/mo) savings honestly", () => {
    expect(classifySavingsBand(1_200)).toBe("high");
    expect(classifySavingsBand(400)).toBe("standard");
    expect(classifySavingsBand(18)).toBe("low");

    const tinyOptimalReport = calculateWorkloadReport([
      {
        id: "tiny-1",
        label: "Tiny classifier",
        modelId: "llama-3.2-3b-instruct",
        requestsPerMonth: 10_000,
        avgInputTokens: 300,
        avgOutputTokens: 50,
        taskType: "classification/extraction",
        qualityRequirement: "cheapest that works",
        repeatedPrefixShare: 0,
        batchShare: 0,
      },
    ]);
    expect(tinyOptimalReport.savingsBand).toBe("low");
    expect(tinyOptimalReport.isAlreadyEfficient).toBe(true);
    expect(tinyOptimalReport.totalMonthlySavings).toBe(0);
  });
});
