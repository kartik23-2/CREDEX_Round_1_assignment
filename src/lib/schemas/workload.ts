import { z } from "zod";

import { getModelById } from "@/data/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/data/model-tiers";

export const taskTypeSchema = z.enum(
  TASK_TYPES as unknown as [string, ...string[]],
) as z.ZodType<(typeof TASK_TYPES)[number]>;

export const qualityRequirementSchema = z.enum(
  QUALITY_REQUIREMENTS as unknown as [string, ...string[]],
) as z.ZodType<(typeof QUALITY_REQUIREMENTS)[number]>;

export const workloadLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    label: z.string().trim().min(1, "Give this workload a short name").max(80),
    modelId: z.string().min(1, "Select a model"),
    requestsPerMonth: z
      .number({ invalid_type_error: "Enter a number" })
      .int("Must be a whole number")
      .min(1, "At least 1 request/month")
      .max(1_000_000_000, "Maximum 1B requests/month"),
    avgInputTokens: z
      .number({ invalid_type_error: "Enter a number" })
      .int("Must be a whole number")
      .min(1, "At least 1 token")
      .max(1_000_000, "Maximum 1M input tokens"),
    avgOutputTokens: z
      .number({ invalid_type_error: "Enter a number" })
      .int("Must be a whole number")
      .min(1, "At least 1 token")
      .max(400_000, "Maximum 400k output tokens"),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    /** Share of input tokens that are a repeated prefix (0 to 1) */
    repeatedPrefixShare: z
      .number({ invalid_type_error: "Enter a number" })
      .min(0, "Must be between 0% and 100%")
      .max(1, "Must be between 0% and 100%"),
    /** Share of requests that can wait up to 24 hours (0 to 1) */
    batchShare: z
      .number({ invalid_type_error: "Enter a number" })
      .min(0, "Must be between 0% and 100%")
      .max(1, "Must be between 0% and 100%"),
  })
  .superRefine((line, ctx) => {
    if (!getModelById(line.modelId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Unknown model id: ${line.modelId}`,
      });
    }
  });

export const workloadLinesSchema = z
  .array(workloadLineSchema)
  .min(1, "Add at least one workload line")
  .max(15, "Maximum 15 workload lines per audit");

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
