import { FaqSection } from "@/components/faq-section";
import { WorkloadForm } from "@/components/workload-form";
import { PRICING_LAST_VERIFIED } from "@/data/models";

const MOCKED_SOCIAL_PROOF = [
  {
    quote:
      "Caught that 70% of our nightly tagging ran on a flagship model and paid for a week of engineering in five minutes.",
    author: "Eng Lead, Series A SaaS",
  },
  {
    quote:
      "The first calculator that didn't invent fake savings when our stack was already lean. Matched our finance sheet.",
    author: "Co-founder, Developer Tools",
  },
  {
    quote:
      "Ordering caching vs. batch discounts so nothing gets double-counted is why we shared the report link in #eng-infra.",
    author: "Staff Engineer, B2B AI",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          TokenTrim by Meterline
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
          Cut your LLM API bill without lowering quality.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
          Describe your workload in plain English or fill the form to uncover model swaps, caching,
          batching, and routing savings in seconds. Free, no login.
        </p>
        <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
          Auto-saves locally · Official list prices verified {PRICING_LAST_VERIFIED} · 6 providers
        </p>
      </header>

      <WorkloadForm />

      {/* Mocked social proof block — explicitly labeled per assignment requirements */}
      <section aria-label="Sample feedback (mocked)" className="mt-14">
        <p className="mb-3 text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
          What teams say <span className="opacity-70">(mocked placeholder preview)</span>
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {MOCKED_SOCIAL_PROOF.map((item) => (
            <figure
              key={item.author}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-sm"
            >
              <blockquote className="leading-relaxed text-[var(--ink)]">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-3 text-xs text-[var(--ink-muted)]">
                Mocked · {item.author}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <FaqSection />

      <footer className="mt-14 border-t border-[var(--border)] pt-6 text-xs text-[var(--ink-muted)]">
        <p>
          TokenTrim by Meterline (fictional company created for the Round 1 engineering assignment).
          Public list prices checked {PRICING_LAST_VERIFIED}.
        </p>
      </footer>
    </main>
  );
}
