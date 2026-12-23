import { describe, expect, it } from "vitest";

import { parseIntakeLlmJson } from "@/lib/schemas/intake";

const validPayload = {
  lines: [
    {
      label: "Customer support bot",
      modelId: "gpt-6.2-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 2_500,
      avgOutputTokens: 450,
      taskType: "chat",
      qualityRequirement: "good enough is fine",
      repeatedPrefixShare: 0.65,
      batchShare: 0,
      inferredFields: ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"],
      inferredReason: "Estimated token counts and 65% repeated prefix from 'long system prompt'.",
    },
    {
      label: "Nightly ticket tagger",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 200_000,
      avgInputTokens: 400,
      avgOutputTokens: 60,
      taskType: "classification/extraction",
      qualityRequirement: "cheapest that works",
      repeatedPrefixShare: 0.25,
      batchShare: 1,
      inferredFields: ["modelId", "avgInputTokens", "avgOutputTokens", "batchShare"],
      inferredReason: "Nightly job implies 100% batch-eligible traffic.",
    },
  ],
  assumptionsNote: "Defaulted support bot to GPT-6.2 Astra based on 'GPT-4-class'.",
};

describe("LLM intake JSON schema validation", () => {
  it("accepts well-formed multi-line intake JSON with inferred fields", () => {
    const result = parseIntakeLlmJson(JSON.stringify(validPayload));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(2);
      expect(result.data.lines[0]?.inferredFields).toContain("repeatedPrefixShare");
    }
  });

  it("rejects empty output", () => {
    const result = parseIntakeLlmJson("   ");
    expect(result.ok).toBe(false);
  });

  it("rejects malformed JSON (e.g., markdown fences or truncated output)", () => {
    const result = parseIntakeLlmJson("```json\n{\"lines\": [}\n```");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("malformed JSON");
    }
  });

  it("rejects hallucinated or unknown model IDs", () => {
    const bad = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], modelId: "gpt-99-mega-fake" }],
    };
    const result = parseIntakeLlmJson(JSON.stringify(bad));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("unrecognized modelId");
    }
  });

  it("rejects extra unexpected fields like hallucinated cost or savings", () => {
    const withCost = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], estimatedMonthlyCost: 1234 }],
    };
    const result = parseIntakeLlmJson(JSON.stringify(withCost));
    expect(result.ok).toBe(false);
  });

  it("rejects out-of-range percentage shares and invalid task types", () => {
    const badShare = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], repeatedPrefixShare: 65 }],
    };
    expect(parseIntakeLlmJson(JSON.stringify(badShare)).ok).toBe(false);

    const badTask = {
      ...validPayload,
      lines: [{ ...validPayload.lines[0], taskType: "magic-workflow" }],
    };
    expect(parseIntakeLlmJson(JSON.stringify(badTask)).ok).toBe(false);
  });

  it("rejects empty lines array", () => {
    const result = parseIntakeLlmJson(JSON.stringify({ lines: [], assumptionsNote: "" }));
    expect(result.ok).toBe(false);
  });
});
