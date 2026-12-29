"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { deleteArchivedLinkAction, unarchiveLinkAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { isLinkExpired } from "@/lib/links";

export type ArchivedLinkItem = {
  id: string;
  label: string;
  url: string;
  note: string;
  locked: boolean;
  hidden: boolean;
  expiresAt: string;
};

const emptySubscribe = () => () => {};

function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminArchives({
  initial,
  nowIso,
}: {
  initial: ArchivedLinkItem[];
  nowIso: string;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [now] = useState(() => new Date(nowIso));
  const [items, setItems] = useState<ArchivedLinkItem[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function unarchive(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await unarchiveLinkAction(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    });
  }

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteArchivedLinkAction(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/admin"
          className="label-mono underline decoration-rule-strong underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
        >
          ← Back to Admin
        </Link>
        {error ? (
          <p role="alert" className="font-mono text-xs text-signal">
            {error}
          </p>
        ) : null}
      </div>

      <section className="grid gap-x-8 gap-y-8 border-t border-rule pt-8 lg:grid-cols-[11rem_1fr]">
        <div>
          <p className="label-mono">Archives</p>
          <p className="label-mono mt-2 tabular-nums text-rule-strong">
            {String(items.length).padStart(2, "0")} archived
          </p>
        </div>

        <div className="max-w-2xl">
          {items.length === 0 ? (
            <div className="border border-dashed border-rule-strong px-6 py-12">
              <p className="label-mono">Archive empty</p>
              <p className="mt-3 text-sm text-muted-foreground">
                Links that pass their expiry date or are manually archived appear here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-rule">
              {items.map((link) => {
                const expired = isLinkExpired(link, now);
                return (
                  <div key={link.id} className="py-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="label-mono">
                          <span className={expired ? "text-signal" : "text-muted-foreground"}>
                            {expired ? "Expired" : "Archived"}
                          </span>
                          {link.hidden ? (
                            <span className="ml-3 text-muted-foreground">Hidden</span>
                          ) : null}
                          {link.locked ? (
                            <span className="ml-3 text-signal">Locked</span>
                          ) : null}
                          {hydrated && link.expiresAt ? (
                            <span className="ml-3 text-muted-foreground">
                              {expired ? "Ended" : "Expires"} {formatExpiry(link.expiresAt)}
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-2 truncate text-base font-medium tracking-tight">
                          {link.label || "Untitled link"}
                        </p>
                        {link.note ? (
                          <p className="mt-1 whitespace-pre-line wrap-break-word text-sm text-muted-foreground">
                            {link.note}
                          </p>
                        ) : null}
                        <p className="mt-1 truncate font-mono text-xs text-muted-foreground">
                          {link.url || "No URL"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={pending}
                          onClick={() => unarchive(link.id)}
                          className="h-7 rounded-[3px] px-2.5 text-xs active:translate-y-px"
                        >
                          Unarchive
                        </Button>
                        <button
                          type="button"
                          aria-label="Remove link"
                          title="Remove link"
                          disabled={pending}
                          onClick={() => remove(link.id)}
                          className="size-7 border border-rule text-sm leading-none transition-colors hover:border-signal hover:text-signal disabled:pointer-events-none disabled:opacity-30"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
