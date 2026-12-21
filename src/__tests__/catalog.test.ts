import { describe, expect, it } from "vitest";

import {
  ELIGIBLE_TIERS,
  MODEL_TIERS,
  ROUTING_EASY_SHARE,
  TASK_TYPES,
} from "@/data/model-tiers";
import { MODELS, PRICING_LAST_VERIFIED, PROVIDERS } from "@/data/models";

describe("Model catalog & tier matrix integrity", () => {
  it("includes at least 6 providers with open-weight coverage", () => {
    expect(PROVIDERS.length).toBeGreaterThanOrEqual(6);
    expect(PROVIDERS.some((p) => p.isOpenWeight)).toBe(true);

    const providersInCatalog = new Set(MODELS.map((m) => m.provider));
    for (const provider of PROVIDERS) {
      expect(providersInCatalog.has(provider.id)).toBe(true);
    }
  });

  it("assigns valid positive pricing, source URLs, and checked date", () => {
    expect(PRICING_LAST_VERIFIED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(MODELS.length).toBeGreaterThanOrEqual(18);

    const ids = new Set<string>();
    for (const model of MODELS) {
      expect(ids.has(model.id)).toBe(false);
      ids.add(model.id);

      expect(model.inputPerM).toBeGreaterThan(0);
      expect(model.outputPerM).toBeGreaterThan(0);
      expect(model.batchDiscount).toBeGreaterThanOrEqual(0);
      expect(model.batchDiscount).toBeLessThan(1);
      expect(model.sourceUrl).toMatch(/^https:\/\//);

      if (model.caching) {
        expect(model.caching.readPerM).toBeLessThan(model.inputPerM);
        expect(model.caching.assumedHitRate).toBeGreaterThan(0);
        expect(model.caching.assumedHitRate).toBeLessThanOrEqual(1);
      }
    }
  });

  it("maps every model to a quality tier across all 6 task types", () => {
    for (const taskType of TASK_TYPES) {
      const tiersForTask = MODEL_TIERS[taskType];
      expect(ROUTING_EASY_SHARE[taskType].share).toBeGreaterThan(0);
      expect(ROUTING_EASY_SHARE[taskType].share).toBeLessThan(1);

      const distinctTiers = new Set(Object.values(tiersForTask));
      expect(distinctTiers.has("frontier")).toBe(true);
      expect(distinctTiers.has("mid")).toBe(true);
      expect(distinctTiers.has("economy")).toBe(true);

      for (const model of MODELS) {
        expect(tiersForTask[model.id]).toBeDefined();
      }
    }

    expect(ELIGIBLE_TIERS["must stay frontier"]).toEqual(["frontier"]);
    expect(ELIGIBLE_TIERS["good enough is fine"]).toEqual(["frontier", "mid"]);
    expect(ELIGIBLE_TIERS["cheapest that works"]).toEqual(["frontier", "mid", "economy"]);
  });
});
