"use client";

import { useState, useTransition } from "react";
import { unlockLink } from "@/app/actions";
import { ArrowUpRight, Check, Lock } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublicLink } from "@/lib/links";

const ROW_GRID =
  "grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-x-4 lg:grid-cols-[11rem_1fr_auto] lg:gap-x-8";

function Index({ children }: { children: string }) {
  return (
    <span className="label-mono text-[11px] tabular-nums transition-colors duration-200 group-hover:text-signal">
      {children}
    </span>
  );
}

export function LinkRow({
  link,
  index,
}: {
  link: PublicLink;
  index: number;
}) {
  const number = String(index + 1).padStart(3, "0");

  if (!link.locked) {
    return (
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer noopener"
        className={`group border-t border-rule py-5 transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:pl-2 ${ROW_GRID}`}
      >
        <Index>{number}</Index>
        <span className="min-w-0">
          <span className="block truncate text-base font-medium tracking-tight">
            {link.label}
          </span>
          {link.note ? (
            <span className="mt-1 block truncate text-sm text-muted-foreground">
              {link.note}
            </span>
          ) : null}
        </span>
        <ArrowUpRight className="size-4 self-center text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal" />
      </a>
    );
  }

  return <LockedRow link={link} number={number} />;
}

function LockedRow({ link, number }: { link: PublicLink; number: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await unlockLink(link.id, password);
      if (result.error) {
        setError(result.error);
        return;
      }
      setUrl(result.url ?? null);
      setPassword("");
    });
  }

  if (url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer noopener"
        className={`group border-t border-rule py-5 transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:pl-2 ${ROW_GRID}`}
      >
        <Index>{number}</Index>
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-base font-medium tracking-tight">
            <Check className="size-3.5 shrink-0 text-signal" />
            <span className="truncate">{link.label}</span>
          </span>
          <span className="mt-1 block truncate font-mono text-xs text-muted-foreground">
            {url}
          </span>
        </span>
        <ArrowUpRight className="size-4 self-center text-signal transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </a>
    );
  }

  return (
    <div className="border-t border-rule py-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`group w-full text-left ${ROW_GRID}`}
      >
        <Index>{number}</Index>
        <span className="min-w-0">
          <span className="block truncate text-base font-medium tracking-tight text-muted-foreground">
            {link.label}
          </span>
          {link.note ? (
            <span className="mt-1 block truncate text-sm text-muted-foreground">
              {link.note}
            </span>
          ) : null}
        </span>
        <span className="label-mono flex items-center gap-1.5 self-center text-signal">
          <Lock className="size-3.5" />
          {open ? "Close" : "Locked"}
        </span>
      </button>

      {open ? (
        <form onSubmit={submit} className="mt-4 lg:pl-[11rem] lg:ml-8">
          <div className="flex max-w-md flex-col gap-2 sm:flex-row">
            <Input
              autoFocus
              type="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label={`Password for ${link.label}`}
              aria-invalid={Boolean(error)}
              className="rounded-none border-0 border-b border-rule-strong bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
            <Button
              type="submit"
              disabled={pending || !password}
              className="rounded-[3px] active:translate-y-px"
            >
              {pending ? "Checking" : "Unlock"}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="mt-2 font-mono text-xs text-signal">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
