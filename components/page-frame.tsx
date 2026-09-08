import Link from "next/link";

/** Shared masthead for the utility pages, matching the index rule treatment. */
export function PageFrame({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 py-16 md:px-10 md:py-24 lg:px-16">
      <div className="rise">
        <div className="flex items-baseline justify-between gap-6 border-b-2 border-foreground pb-4">
          <div>
            <p className="label-mono">{eyebrow}</p>
            <h1 className="mt-2 text-3xl font-medium tracking-tight md:text-4xl">
              {title}
            </h1>
          </div>
          <Link
            href="/"
            className="label-mono shrink-0 underline decoration-rule-strong underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
          >
            Index
          </Link>
        </div>
        {intro ? (
          <p className="mt-6 max-w-[62ch] text-base leading-relaxed text-muted-foreground">
            {intro}
          </p>
        ) : null}
      </div>
      <div className="rise mt-12" style={{ "--i": 1 } as React.CSSProperties}>
        {children}
      </div>
    </main>
  );
}
