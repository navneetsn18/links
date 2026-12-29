"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { logout, saveSite, type SiteDraft } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isLinkArchived, isLinkExpired } from "@/lib/links";

export type EditorLink = {
  id: string;
  label: string;
  url: string;
  note: string;
  hasPassword: boolean;
  newPassword: string;
  removePassword: boolean;
  expiresAt: string;
  archived: boolean;
};

export type EditorState = {
  now: string;
  name: string;
  role: string;
  location: string;
  bio: string;
  links: EditorLink[];
};

const fieldClass =
  "rounded-none border-0 border-b border-rule-strong bg-transparent px-0 shadow-none focus-visible:ring-0";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="label-mono">{label}</Label>
      {children}
      {hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

const emptySubscribe = () => () => {};

function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function toLocalInputValue(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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

export function AdminEditor({ initial }: { initial: EditorState }) {
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => new Date(initial.now));
  const [state, setState] = useState<EditorState>(initial);
  const [status, setStatus] = useState<
    { kind: "idle" } | { kind: "saved" } | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [pending, startTransition] = useTransition();

  const activeLinks = state.links.filter((l) => !isLinkArchived(l, now));
  const archivedLinks = state.links.filter((l) => isLinkArchived(l, now));

  function patchLink(id: string, patch: Partial<EditorLink>) {
    setNow(new Date());
    setState((s) => ({
      ...s,
      links: s.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }

  function moveActive(activeIndex: number, delta: number) {
    setState((s) => {
      const activeIds = s.links.filter((l) => !isLinkArchived(l, now)).map((l) => l.id);
      const targetActiveIndex = activeIndex + delta;
      if (targetActiveIndex < 0 || targetActiveIndex >= activeIds.length) return s;

      const fromId = activeIds[activeIndex];
      const toId = activeIds[targetActiveIndex];
      const fromIdx = s.links.findIndex((l) => l.id === fromId);
      const toIdx = s.links.findIndex((l) => l.id === toId);
      if (fromIdx === -1 || toIdx === -1) return s;

      const next = [...s.links];
      [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
      return { ...s, links: next };
    });
  }

  function unarchiveLink(link: EditorLink) {
    const currentNow = new Date();
    setNow(currentNow);
    const expired = isLinkExpired(link, currentNow);
    patchLink(link.id, {
      archived: false,
      ...(expired ? { expiresAt: "" } : {}),
    });
  }

  function addLink() {
    setState((s) => ({
      ...s,
      links: [
        ...s.links,
        {
          id: crypto.randomUUID(),
          label: "",
          url: "",
          note: "",
          hasPassword: false,
          newPassword: "",
          removePassword: false,
          expiresAt: "",
          archived: false,
        },
      ],
    }));
  }

  function save() {
    setStatus({ kind: "idle" });
    const draft: SiteDraft = {
      name: state.name,
      role: state.role,
      location: state.location,
      bio: state.bio,
      links: state.links.map((l) => ({
        id: l.id,
        label: l.label,
        url: l.url,
        note: l.note,
        newPassword: l.newPassword,
        removePassword: l.removePassword,
        expiresAt: l.expiresAt,
        archived: l.archived,
      })),
    };
    startTransition(async () => {
      const result = await saveSite(draft);
      if (result.error) {
        setStatus({ kind: "error", message: result.error });
        return;
      }
      setStatus({ kind: "saved" });
      setState((s) => ({
        ...s,
        links: s.links.map((l) => ({
          ...l,
          hasPassword: l.removePassword ? false : l.hasPassword || Boolean(l.newPassword),
          newPassword: "",
          removePassword: false,
        })),
      }));
    });
  }

  return (
    <div className="flex flex-col gap-16">
      <section className="grid gap-x-8 gap-y-8 border-t border-rule pt-8 lg:grid-cols-[11rem_1fr]">
        <p className="label-mono">Identity</p>
        <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
          <Field label="Name">
            <Input
              value={state.name}
              onChange={(e) => setState({ ...state, name: e.target.value })}
              className={fieldClass}
            />
          </Field>
          <Field label="Role">
            <Input
              value={state.role}
              onChange={(e) => setState({ ...state, role: e.target.value })}
              className={fieldClass}
            />
          </Field>
          <Field label="Location">
            <Input
              value={state.location}
              onChange={(e) => setState({ ...state, location: e.target.value })}
              className={fieldClass}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Bio">
              <Textarea
                rows={3}
                value={state.bio}
                onChange={(e) => setState({ ...state, bio: e.target.value })}
                className={`${fieldClass} resize-none`}
              />
            </Field>
          </div>
        </div>
      </section>

      <section className="grid gap-x-8 gap-y-8 border-t border-rule pt-8 lg:grid-cols-[11rem_1fr]">
        <div>
          <p className="label-mono">Links</p>
          <p className="label-mono mt-2 tabular-nums text-rule-strong">
            {String(activeLinks.length).padStart(2, "0")} active
          </p>
        </div>

        <div className="max-w-2xl">
          {activeLinks.length === 0 ? (
            <div className="border border-dashed border-rule-strong px-6 py-12">
              <p className="label-mono">No active links</p>
              <p className="mt-3 text-sm text-muted-foreground">
                Add an entry or unarchive one below to publish your index.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-rule">
              {activeLinks.map((link, i) => (
                <LinkEditor
                  key={link.id}
                  link={link}
                  index={i}
                  isFirst={i === 0}
                  isLast={i === activeLinks.length - 1}
                  hydrated={hydrated}
                  onPatch={(patch) => patchLink(link.id, patch)}
                  onMove={(delta) => moveActive(i, delta)}
                  onArchive={() => patchLink(link.id, { archived: true })}
                  onRemove={() =>
                    setState((s) => ({
                      ...s,
                      links: s.links.filter((l) => l.id !== link.id),
                    }))
                  }
                />
              ))}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={addLink}
            className="mt-6 rounded-[3px] active:translate-y-px"
          >
            Add link
          </Button>
        </div>
      </section>

      <section className="grid gap-x-8 gap-y-8 border-t border-rule pt-8 lg:grid-cols-[11rem_1fr]">
        <div>
          <p className="label-mono">Archives</p>
          <p className="label-mono mt-2 tabular-nums text-rule-strong">
            {String(archivedLinks.length).padStart(2, "0")} archived
          </p>
        </div>

        <div className="max-w-2xl">
          {archivedLinks.length === 0 ? (
            <div className="border border-dashed border-rule-strong px-6 py-12">
              <p className="label-mono">Archive empty</p>
              <p className="mt-3 text-sm text-muted-foreground">
                Links that pass their expiry date or are manually archived appear here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-rule">
              {archivedLinks.map((link) => (
                <ArchivedLinkRow
                  key={link.id}
                  link={link}
                  now={now}
                  hydrated={hydrated}
                  onUnarchive={() => unarchiveLink(link)}
                  onRemove={() =>
                    setState((s) => ({
                      ...s,
                      links: s.links.filter((l) => l.id !== link.id),
                    }))
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-4 border-t-2 border-foreground pt-6">
        <Button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-[3px] active:translate-y-px"
        >
          {pending ? "Publishing" : "Publish changes"}
        </Button>
        <form action={logout}>
          <Button
            type="submit"
            variant="ghost"
            className="label-mono rounded-[3px] active:translate-y-px"
          >
            Sign out
          </Button>
        </form>
        <span aria-live="polite" className="font-mono text-xs">
          {status.kind === "saved" ? (
            <span className="text-muted-foreground">Published.</span>
          ) : null}
          {status.kind === "error" ? (
            <span className="text-signal">{status.message}</span>
          ) : null}
        </span>
      </section>
    </div>
  );
}

function LinkEditor({
  link,
  index,
  isFirst,
  isLast,
  hydrated,
  onPatch,
  onMove,
  onArchive,
  onRemove,
}: {
  link: EditorLink;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  hydrated: boolean;
  onPatch: (patch: Partial<EditorLink>) => void;
  onMove: (delta: number) => void;
  onArchive: () => void;
  onRemove: () => void;
}) {
  const locked = link.removePassword ? false : link.hasPassword || Boolean(link.newPassword);

  return (
    <div className="py-6">
      <div className="flex items-center justify-between gap-4">
        <p className="label-mono tabular-nums">
          {String(index + 1).padStart(3, "0")}
          {locked ? <span className="ml-3 text-signal">Locked</span> : null}
          {hydrated && link.expiresAt ? (
            <span className="ml-3 text-muted-foreground">
              Expires {formatExpiry(link.expiresAt)}
            </span>
          ) : null}
        </p>
        <div className="flex items-center gap-1">
          <IconButton label="Move up" disabled={isFirst} onClick={() => onMove(-1)}>
            ↑
          </IconButton>
          <IconButton label="Move down" disabled={isLast} onClick={() => onMove(1)}>
            ↓
          </IconButton>
          <button
            type="button"
            onClick={onArchive}
            className="h-7 border border-rule px-2 text-xs leading-none transition-colors hover:border-foreground"
          >
            Archive
          </button>
          <IconButton label="Remove link" onClick={onRemove} destructive>
            ×
          </IconButton>
        </div>
      </div>

      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <Field label="Label">
          <Input
            value={link.label}
            onChange={(e) => onPatch({ label: e.target.value })}
            placeholder="GitHub"
            className={fieldClass}
          />
        </Field>
        <Field label="Note">
          <Input
            value={link.note}
            onChange={(e) => onPatch({ note: e.target.value })}
            placeholder="Optional one-liner"
            className={fieldClass}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="URL">
            <Input
              value={link.url}
              onChange={(e) => onPatch({ url: e.target.value })}
              placeholder="https://"
              inputMode="url"
              className={`${fieldClass} font-mono text-sm`}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Expiry"
            hint="Optional. Once this date passes, the link moves to Archives automatically."
          >
            <div className="flex items-center gap-3">
              <Input
                type="datetime-local"
                value={hydrated ? toLocalInputValue(link.expiresAt) : ""}
                onChange={(e) => {
                  const val = e.target.value;
                  onPatch({
                    expiresAt: val ? new Date(val).toISOString() : "",
                  });
                }}
                className={`${fieldClass} font-mono text-sm`}
              />
              {link.expiresAt ? (
                <button
                  type="button"
                  onClick={() => onPatch({ expiresAt: "" })}
                  className="label-mono shrink-0 text-muted-foreground underline decoration-rule-strong underline-offset-4 transition-colors hover:text-foreground"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label={link.hasPassword ? "Replace password" : "Set password"}
            hint={
              link.hasPassword
                ? "Leave blank to keep the current password."
                : "Leave blank to keep this link open to everyone."
            }
          >
            <Input
              type="password"
              value={link.newPassword}
              onChange={(e) => onPatch({ newPassword: e.target.value, removePassword: false })}
              placeholder={link.hasPassword ? "New password" : "Password"}
              autoComplete="new-password"
              className={fieldClass}
            />
          </Field>
          {link.hasPassword ? (
            <label className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={link.removePassword}
                onChange={(e) =>
                  onPatch({ removePassword: e.target.checked, newPassword: "" })
                }
                className="size-3.5 accent-[var(--signal)]"
              />
              Remove password and make this link public
            </label>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ArchivedLinkRow({
  link,
  now,
  hydrated,
  onUnarchive,
  onRemove,
}: {
  link: EditorLink;
  now: Date;
  hydrated: boolean;
  onUnarchive: () => void;
  onRemove: () => void;
}) {
  const locked = link.removePassword ? false : link.hasPassword || Boolean(link.newPassword);
  const expired = isLinkExpired(link, now);

  return (
    <div className="py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="label-mono">
            <span className={expired ? "text-signal" : "text-muted-foreground"}>
              {expired ? "Expired" : "Archived"}
            </span>
            {locked ? <span className="ml-3 text-signal">Locked</span> : null}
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
            onClick={onUnarchive}
            className="h-7 rounded-[3px] px-2.5 text-xs active:translate-y-px"
          >
            Unarchive
          </Button>
          <IconButton label="Remove link" onClick={onRemove} destructive>
            ×
          </IconButton>
        </div>
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  destructive,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`size-7 border border-rule text-sm leading-none transition-colors hover:border-foreground disabled:pointer-events-none disabled:opacity-30 ${
        destructive ? "hover:border-signal hover:text-signal" : ""
      }`}
    >
      {children}
    </button>
  );
}
