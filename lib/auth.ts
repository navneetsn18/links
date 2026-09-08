import { cookies } from "next/headers";
import { constantTimeEquals, tokenFor } from "@/lib/password";

export { hashPassword, verifyPassword } from "@/lib/password";

const COOKIE = "admin_session";

export function adminHash(): string | null {
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  return hash ? hash : null;
}

export async function createSession(hash: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, tokenFor(hash), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const hash = adminHash();
  if (!hash) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  return constantTimeEquals(tokenFor(hash), value);
}

/**
 * ponytail: per-instance in-memory throttle. Serverless means it is best-effort,
 * and scrypt itself costs roughly 100ms per attempt. Move to Redis if abuse shows up.
 */
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 8;

export function rateLimit(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_ATTEMPTS;
}
