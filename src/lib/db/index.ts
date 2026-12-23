import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

import * as schema from "@/lib/db/schema";

export type AppDb = NeonHttpDatabase<typeof schema>;

let cachedDb: AppDb | null = null;

/**
 * Returns a typed Drizzle client when DATABASE_URL is configured, or null so
 * local development and non-DB preview environments degrade gracefully.
 */
export function getDb(): AppDb | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes("host/dbname")) {
    return null;
  }
  if (!cachedDb) {
    const sql = neon(url);
    cachedDb = drizzle(sql, { schema });
  }
  return cachedDb;
}
