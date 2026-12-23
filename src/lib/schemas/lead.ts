import { z } from "zod";

import { workloadLinesSchema } from "@/lib/schemas/workload";

export const SPEND_BANDS = [
  "Under $500/mo",
  "$500 - $2,000/mo",
  "$2,000 - $10,000/mo",
  "$10,000 - $50,000/mo",
  "$50,000+/mo",
] as const;

export const USER_ROLES = [
  "Founder / CEO",
  "CTO / VP Engineering",
  "Engineering Lead / Staff",
  "ML / AI Engineer",
  "Software Developer",
  "Product Manager",
  "Other",
] as const;

export const leadCaptureSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.enum(USER_ROLES).optional().or(z.literal("")),
  spendBand: z.enum(SPEND_BANDS).optional().or(z.literal("")),
  source: z.enum(["report_save", "meterline_call", "price_alert"]).default("report_save"),
  /** Hidden honeypot field — bots fill it, humans never do */
  website: z.string().max(200).optional().or(z.literal("")),
});

export const createReportRequestSchema = z.object({
  lines: workloadLinesSchema,
  lead: leadCaptureSchema.optional(),
});

export const priceAlertRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
  lines: workloadLinesSchema,
  website: z.string().max(200).optional().or(z.literal("")),
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;
export type CreateReportRequest = z.infer<typeof createReportRequestSchema>;
export type PriceAlertRequest = z.infer<typeof priceAlertRequestSchema>;
