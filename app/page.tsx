import Link from "next/link";
import { LinkRow } from "@/components/link-row";
import { toPublicLinks } from "@/lib/links";
import { readData } from "@/lib/site-data";

export const dynamic = "force-dynamic";

function stamp(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getTime() === 0) return null;
  return date.toISOString().slice(0, 10).replaceAll("-", ".");
}

export default async function Home() {
  const data = await readData();

  // Locked URLs never leave the server.
  const links = toPublicLinks(data.links);

  const updated = stamp(data.updatedAt);

  return (
    <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 py-20 md:px-10 md:py-28 lg:px-16">
      <header className="rise" style={{ "--i": 0 } as React.CSSProperties}>
        <div className="flex items-end justify-between gap-6 border-b-2 border-foreground pb-4">
          <h1 className="text-3xl font-medium leading-[0.95] tracking-tight sm:text-4xl md:text-5xl">
            {data.name}
          </h1>
          <p className="label-mono shrink-0 pb-1 tabular-nums">
            IDX / {String(links.length).padStart(2, "0")}
          </p>
        </div>

        <div className="mt-8 grid gap-x-8 gap-y-4 lg:grid-cols-[11rem_1fr]">
          <p className="label-mono leading-relaxed">
            {data.role}
            {data.role && data.location ? <br /> : null}
            {data.location}
          </p>
          {data.bio ? (
            <p className="max-w-[54ch] text-base leading-relaxed text-muted-foreground">
              {data.bio}
            </p>
          ) : null}
        </div>
      </header>

      <section aria-label="Links" className="mt-16 md:mt-20">
        {links.length === 0 ? (
          <div
            className="rise border-t border-rule py-16"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            <p className="label-mono">Index empty</p>
            <p className="mt-3 max-w-[46ch] text-base text-muted-foreground">
              No links published yet. Sign in to the admin panel to add the
              first one.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {links.map((link, i) => (
              <div
                key={link.id}
                className="rise"
                style={{ "--i": i + 1 } as React.CSSProperties}
              >
                <LinkRow link={link} index={i} />
              </div>
            ))}
          </div>
        )}
        <div className="border-t border-rule" />
      </section>

      <footer
        className="rise mt-16 flex items-baseline justify-between gap-4"
        style={{ "--i": links.length + 1 } as React.CSSProperties}
      >
        <p className="label-mono tabular-nums">
          {updated ? `Last updated ${updated}` : "Not published yet"}
        </p>
        <Link
          href="/admin"
          className="label-mono underline decoration-rule-strong underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
        >
          Admin
        </Link>
      </footer>
    </main>
  );
}
