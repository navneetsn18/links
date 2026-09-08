"use client";

import { useState, useTransition } from "react";
import { logout, saveSite, type SiteDraft } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type EditorLink = {
  id: string;
  label: string;
  url: string;
  note: string;
  hasPassword: boolean;
  newPassword: string;
  removePassword: boolean;
};

export type EditorState = {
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

export function AdminEditor({ initial }: { initial: EditorState }) {
  const [state, setState] = useState<EditorState>(initial);
  const [status, setStatus] = useState<
    { kind: "idle" } | { kind: "saved" } | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [pending, startTransition] = useTransition();

  function patchLink(id: string, patch: Partial<EditorLink>) {
    setState((s) => ({
      ...s,
      links: s.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }

  function move(index: number, delta: number) {
    setState((s) => {
      const next = [...s.links];
      const target = index + delta;
      if (target < 0 || target >= next.length) return s;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...s, links: next };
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
            {String(state.links.length).padStart(2, "0")} total
          </p>
        </div>

        <div className="max-w-2xl">
          {state.links.length === 0 ? (
            <div className="border border-dashed border-rule-strong px-6 py-12">
              <p className="label-mono">No links</p>
              <p className="mt-3 text-sm text-muted-foreground">
                Add the first entry to publish your index.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-rule">
              {state.links.map((link, i) => (
                <LinkEditor
                  key={link.id}
                  link={link}
                  index={i}
                  isFirst={i === 0}
                  isLast={i === state.links.length - 1}
                  onPatch={(patch) => patchLink(link.id, patch)}
                  onMove={(delta) => move(i, delta)}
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
  onPatch,
  onMove,
  onRemove,
}: {
  link: EditorLink;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onPatch: (patch: Partial<EditorLink>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  const locked = link.removePassword ? false : link.hasPassword || Boolean(link.newPassword);

  return (
    <div className="py-6">
      <div className="flex items-center justify-between gap-4">
        <p className="label-mono tabular-nums">
          {String(index + 1).padStart(3, "0")}
          {locked ? <span className="ml-3 text-signal">Locked</span> : null}
        </p>
        <div className="flex items-center gap-1">
          <IconButton label="Move up" disabled={isFirst} onClick={() => onMove(-1)}>
            ↑
          </IconButton>
          <IconButton label="Move down" disabled={isLast} onClick={() => onMove(1)}>
            ↓
          </IconButton>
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
