import type { WorkloadLine } from "@/lib/schemas/workload";

export interface WorkloadPreset {
  id: string;
  name: string;
  summary: string;
  lines: WorkloadLine[];
}

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "support-bot",
    label: "Support assistant",
    modelId: "gpt-6.2-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_200,
    avgOutputTokens: 450,
    taskType: "chat",
    qualityRequirement: "good enough is fine",
    repeatedPrefixShare: 0.6,
    batchShare: 0,
  },
  {
    id: "ticket-tagger",
    label: "Nightly ticket tagging",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 80,
    taskType: "classification/extraction",
    qualityRequirement: "cheapest that works",
    repeatedPrefixShare: 0.35,
    batchShare: 1.0,
  },
];

export const WORKLOAD_PRESETS: ReadonlyArray<WorkloadPreset> = [
  {
    id: "saas-support",
    name: "Support SaaS",
    summary: "Chat bot + nightly ticket tagger",
    lines: DEFAULT_WORKLOAD_LINES,
  },
  {
    id: "agentic-b2b",
    name: "B2B Coding & Agents",
    summary: "PR reviewer + RAG docs + eval suite",
    lines: [
      {
        id: "pr-reviewer",
        label: "Code review agent",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 35_000,
        avgInputTokens: 6_500,
        avgOutputTokens: 900,
        taskType: "code generation",
        qualityRequirement: "must stay frontier",
        repeatedPrefixShare: 0.55,
        batchShare: 0.25,
      },
      {
        id: "rag-docs",
        label: "Internal docs Q&A",
        modelId: "gpt-6.2-astra",
        requestsPerMonth: 90_000,
        avgInputTokens: 4_800,
        avgOutputTokens: 380,
        taskType: "RAG/Q&A",
        qualityRequirement: "good enough is fine",
        repeatedPrefixShare: 0.5,
        batchShare: 0,
      },
      {
        id: "nightly-summary",
        label: "Daily thread digests",
        modelId: "gemini-4-carbon",
        requestsPerMonth: 50_000,
        avgInputTokens: 5_000,
        avgOutputTokens: 300,
        taskType: "summarisation",
        qualityRequirement: "cheapest that works",
        repeatedPrefixShare: 0.2,
        batchShare: 0.9,
      },
    ],
  },
  {
    id: "already-lean",
    name: "Already Lean Stack",
    summary: "See our honest low-savings view",
    lines: [
      {
        id: "lean-classifier",
        label: "Spam & intent router",
        modelId: "llama-3.2-3b-instruct",
        requestsPerMonth: 120_000,
        avgInputTokens: 350,
        avgOutputTokens: 40,
        taskType: "classification/extraction",
        qualityRequirement: "cheapest that works",
        repeatedPrefixShare: 0,
        batchShare: 0.5,
      },
    ],
  },
];
