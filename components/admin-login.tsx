"use client";

import { useActionState } from "react";
import { login, type ActionState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: ActionState = {};

export function AdminLogin({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(login, initial);

  if (!configured) {
    return (
      <div className="max-w-[62ch] border-t border-rule pt-8">
        <p className="label-mono text-signal">Not configured</p>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          This deployment has no <code className="font-mono text-foreground">ADMIN_PASSWORD_HASH</code>{" "}
          set. Generate one on the hash page, add it as an environment variable
          in your Vercel project, then redeploy.
        </p>
        <a
          href="/hash-gen"
          className="label-mono mt-6 inline-block underline decoration-rule-strong underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
        >
          Open hash generator
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="max-w-sm border-t border-rule pt-8">
      <div className="flex flex-col gap-2">
        <Label htmlFor="password" className="label-mono">
          Admin password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          aria-invalid={Boolean(state.error)}
          className="rounded-none border-0 border-b border-rule-strong bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
        {state.error ? (
          <p role="alert" className="font-mono text-xs text-signal">
            {state.error}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="mt-6 rounded-[3px] active:translate-y-px"
      >
        {pending ? "Checking" : "Sign in"}
      </Button>
    </form>
  );
}
