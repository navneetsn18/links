import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LEN = 32;
const SESSION_MESSAGE = "admin-session-v1";

/** Produces `scrypt:<salt>:<key>`, the format stored in ADMIN_PASSWORD_HASH. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, salt, KEY_LEN).toString("hex");
  return `scrypt:${salt}:${key}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, key] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !key) return false;
  if (!/^[0-9a-f]+$/i.test(key) || key.length !== KEY_LEN * 2) return false;
  const expected = Buffer.from(key, "hex");
  return timingSafeEqual(expected, scryptSync(password, salt, KEY_LEN));
}

/**
 * The session cookie is an HMAC keyed by the password hash, so it is derivable
 * only on the server and is invalidated automatically when the hash is rotated.
 * ponytail: stateless token, no session store. Add one if you need remote logout.
 */
export function tokenFor(hash: string): string {
  return createHmac("sha256", hash).update(SESSION_MESSAGE).digest("hex");
}

export function constantTimeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}
