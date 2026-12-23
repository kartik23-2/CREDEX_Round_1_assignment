import { z } from "zod";

import { getModelById } from "@/data/models";
import { qualityRequirementSchema, taskTypeSchema } from "@/lib/schemas/workload";

export const MAX_INTAKE_INPUT_CHARS = 1500;
export const MIN_INTAKE_INPUT_CHARS = 10;

export const INFERRED_FIELD_KEYS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchShare",
] as const;

export type InferredFieldKey = (typeof INFERRED_FIELD_KEYS)[number];

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(MIN_INTAKE_INPUT_CHARS, `Describe your workload in at least ${MIN_INTAKE_INPUT_CHARS} characters`)
    .max(MAX_INTAKE_INPUT_CHARS, `Keep descriptions under ${MAX_INTAKE_INPUT_CHARS} characters`),
});

/**
 * Strict schema validated in code against raw LLM JSON output.
 * Deliberately rejects unknown models, costs, or savings fields — the LLM
 * only extracts workload parameters, never prices or recommendations.
 */
export const intakeExtractedLineSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    modelId: z.string().trim().min(1),
    requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(1_000_000),
    avgOutputTokens: z.number().int().min(1).max(400_000),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixShare: z.number().min(0).max(1),
    batchShare: z.number().min(0).max(1),
    inferredFields: z.array(z.enum(INFERRED_FIELD_KEYS)).default([]),
    inferredReason: z.string().trim().max(240).default(""),
  })
  .strict()
  .superRefine((line, ctx) => {
    if (!getModelById(line.modelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `LLM returned unrecognized modelId "${line.modelId}"`,
      });
    }
  });

export const intakeLlmOutputSchema = z
  .object({
    lines: z.array(intakeExtractedLineSchema).min(1).max(8),
    assumptionsNote: z.string().trim().max(400).default(""),
  })
  .strict();

export type IntakeExtractedLine = z.infer<typeof intakeExtractedLineSchema>;
export type IntakeLlmOutput = z.infer<typeof intakeLlmOutputSchema>;

/**
 * Parse and strictly validate a raw JSON string returned by the intake LLM.
 */
export function parseIntakeLlmJson(raw: string):
  | { ok: true; data: IntakeLlmOutput }
  | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Intake model returned an empty response." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "Intake model returned malformed JSON." };
  }

  const result = intakeLlmOutputSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue?.path.join(".") || "root";
    return {
      ok: false,
      error: `Intake output failed schema validation at ${path}: ${firstIssue?.message ?? "invalid value"}`,
    };
  }

  return { ok: true, data: result.data };
}
