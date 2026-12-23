export const FAQ_ITEMS: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: "Is my data stored?",
    answer:
      "Only if you choose to save a report or subscribe to price-drop alerts. Draft inputs stay in your browser localStorage. Public report links strip your email address and company name completely — only models, token volumes, and savings appear publicly. Do not paste API keys or confidential prompts into the optional free-tier AI intake box.",
  },
  {
    question: "How accurate is this?",
    answer:
      "Every rate traces to official OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Together AI pricing pages verified on the date shown above. Cost math is deterministic and strictly ordered (downgrade → routing → caching → batch) so levers never double-count. Real bills vary slightly with cache hit rates, reasoning tokens, and regional pricing.",
  },
  {
    question: "Why do you only ask for an email after showing results?",
    answer:
      "You get the full breakdown, top-3 model comparison, and annual savings figure immediately with zero login. Email is optional for saving a permanent shareable link, subscribing to price-drop alerts, or requesting a Meterline review.",
  },
  {
    question: "Where is AI used in this tool?",
    answer:
      "Strictly in the optional plain-English intake box to convert prose into editable form fields. Every guessed value gets an Inferred badge for your review before calculation. All pricing math and recommendations are deterministic code — and the tool works identically with AI turned off.",
  },
  {
    question: "What is Meterline's 20% committed capacity discount?",
    answer:
      "It is an assumed flat 20% discount applied on top of your post-lever optimized list bill, never your unoptimized baseline. If your stack saves under $50/month, we tell you honestly and offer a price-drop alert instead.",
  },
];

export function FaqSection() {
  return (
    <section aria-label="Frequently asked questions" className="mt-16 border-t border-[var(--border)] pt-12">
      <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
        Frequently asked questions
      </h2>
      <div className="mt-6 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
        {FAQ_ITEMS.map((item) => (
          <details key={item.question} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--ink)] focus:outline-none">
              <span>{item.question}</span>
              <span
                aria-hidden="true"
                className="font-mono text-base text-[var(--ink-muted)] transition group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
