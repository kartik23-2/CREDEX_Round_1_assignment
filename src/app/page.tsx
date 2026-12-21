export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-medium tracking-wide uppercase text-[var(--accent)]">
        TokenTrim by Meterline
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
        Stop overpaying for every LLM token.
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">
        Day 1 foundation is live. Workload builder, plain-English intake, deterministic cost
        engine, and shareable savings reports are coming next.
      </p>
    </main>
  );
}
