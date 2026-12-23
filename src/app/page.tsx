import { WorkloadForm } from "@/components/workload-form";
import { PRICING_LAST_VERIFIED } from "@/data/models";

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          TokenTrim by Meterline
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
          Stop overpaying for every LLM token.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
          Describe your workload to see what you spend today, which cheaper models hold your
          quality bar, and the exact savings from caching, batching, and routing. Free, no login.
        </p>
        <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
          Form auto-saves in your browser · Published list prices verified {PRICING_LAST_VERIFIED}
        </p>
      </header>

      <WorkloadForm />
    </main>
  );
}
