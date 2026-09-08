"use client";

import { useActionState, useState } from "react";
import { generateHash } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function HashForm() {
  const [state, action, pending] = useActionState(generateHash, {});
  const [copied, setCopied] = useState(false);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-x-8 gap-y-8 border-t border-rule pt-8 lg:grid-cols-[11rem_1fr]">
      <p className="label-mono">Generate</p>

      <div className="max-w-2xl">
        <form action={action} className="flex max-w-sm flex-col gap-2">
          <Label htmlFor="password" className="label-mono">
            Password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="off"
            minLength={8}
            required
            aria-invalid={Boolean(state.error)}
            className="rounded-none border-0 border-b border-rule-strong bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          <p className="text-xs text-muted-foreground">
            At least 8 characters. The password is hashed on the server and
            never stored.
          </p>
          {state.error ? (
            <p role="alert" className="font-mono text-xs text-signal">
              {state.error}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={pending}
            className="mt-4 w-fit rounded-[3px] active:translate-y-px"
          >
            {pending ? "Hashing" : "Generate hash"}
          </Button>
        </form>

        {state.hash ? (
          <div className="mt-10 border-t border-rule pt-6">
            <div className="flex items-center justify-between gap-4">
              <p className="label-mono">ADMIN_PASSWORD_HASH</p>
              <button
                type="button"
                onClick={() => copy(state.hash!)}
                className="label-mono underline decoration-rule-strong underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto bg-secondary p-4 font-mono text-xs leading-relaxed">
              {state.hash}
            </pre>
            <ol className="mt-6 flex flex-col gap-2 text-sm text-muted-foreground">
              <li>
                <span className="label-mono mr-3">01</span>
                Copy the value above.
              </li>
              <li>
                <span className="label-mono mr-3">02</span>
                In Vercel, open Project Settings, then Environment Variables.
              </li>
              <li>
                <span className="label-mono mr-3">03</span>
                Add it as{" "}
                <code className="font-mono text-foreground">ADMIN_PASSWORD_HASH</code>{" "}
                for Production and Preview.
              </li>
              <li>
                <span className="label-mono mr-3">04</span>
                Redeploy, then sign in at /admin with the plain password.
              </li>
            </ol>
          </div>
        ) : null}
      </div>
    </div>
  );
}
