import { z } from "zod";

import { INFERRED_FIELD_KEYS, type InferredFieldKey } from "@/lib/schemas/intake";
import { workloadLinesSchema, type WorkloadLine } from "@/lib/schemas/workload";

const STORAGE_KEY = "tokentrim_workload_state_v1";
const STORAGE_VERSION = 1;

const persistedStateSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  lines: workloadLinesSchema,
  intakeDraft: z.string().max(1500).default(""),
  inferredMap: z.record(z.string(), z.array(z.enum(INFERRED_FIELD_KEYS))).default({}),
  savedAt: z.string(),
});

export interface PersistedWorkloadState {
  lines: WorkloadLine[];
  intakeDraft: string;
  inferredMap: Record<string, InferredFieldKey[]>;
}

export function loadWorkloadState(): PersistedWorkloadState | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as unknown;
    const validated = persistedStateSchema.safeParse(parsed);
    if (!validated.success) {
      // Drop incompatible/corrupted state cleanly so the form never crashes
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return {
      lines: validated.data.lines,
      intakeDraft: validated.data.intakeDraft,
      inferredMap: validated.data.inferredMap,
    };
  } catch {
    return null;
  }
}

export function saveWorkloadState(state: PersistedWorkloadState): void {
  if (typeof window === "undefined") return;

  try {
    const payload = {
      version: STORAGE_VERSION,
      lines: state.lines,
      intakeDraft: state.intakeDraft,
      inferredMap: state.inferredMap,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing write errors silently
  }
}

export function clearWorkloadState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
