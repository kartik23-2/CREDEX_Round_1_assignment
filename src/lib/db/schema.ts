import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import type { WorkloadCostReport } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/schemas/workload";

export const reports = pgTable("reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  workloadJson: jsonb("workload_json").$type<WorkloadLine[]>().notNull(),
  resultsJson: jsonb("results_json").$type<WorkloadCostReport>().notNull(),
  pricingDate: text("pricing_date").notNull(),
  engineVersion: text("engine_version").notNull(),
  currentMonthlyUsd: doublePrecision("current_monthly_usd").notNull(),
  optimizedMonthlyUsd: doublePrecision("optimized_monthly_usd").notNull(),
  monthlySavingsUsd: doublePrecision("monthly_savings_usd").notNull(),
  annualSavingsUsd: doublePrecision("annual_savings_usd").notNull(),
  isHighValue: boolean("is_high_value").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Private lead records. NEVER returned on any public route or /r/[slug].
 */
export const leads = pgTable("leads", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportId: uuid("report_id").references(() => reports.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  companyName: text("company_name"),
  role: text("role"),
  spendBand: text("spend_band"),
  source: text("source").notNull().default("report_save"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const priceAlerts = pgTable("price_alerts", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull(),
  reportId: uuid("report_id").references(() => reports.id, { onDelete: "set null" }),
  stackSnapshotJson: jsonb("stack_snapshot_json").$type<WorkloadLine[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Durable fixed-window rate limiter keyed by "<endpoint>:<salted_ip_hash>".
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Durable global daily LLM usage/spend tracker (UTC YYYY-MM-DD key).
 * Guarantees intake calls stay strictly under the $5/day mandate.
 */
export const llmSpendDaily = pgTable("llm_spend_daily", {
  day: text("day").primaryKey(),
  estimatedUsd: doublePrecision("estimated_usd").notNull().default(0),
  actualUsd: doublePrecision("actual_usd").notNull().default(0),
  requestCount: integer("request_count").notNull().default(0),
  cappedHits: integer("capped_hits").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
