import assert from "node:assert/strict";
import test from "node:test";
import { constantTimeEquals, hashPassword, tokenFor, verifyPassword } from "./password.ts";
import { toPublicLinks } from "./links.ts";

test("verifyPassword accepts the right password and rejects the rest", () => {
  const hash = hashPassword("correct horse battery staple");
  assert.equal(verifyPassword("correct horse battery staple", hash), true);
  assert.equal(verifyPassword("Correct horse battery staple", hash), false);
  assert.equal(verifyPassword("", hash), false);
});

test("verifyPassword rejects malformed stored values instead of throwing", () => {
  for (const bad of ["", "plaintext", "scrypt:", "scrypt::", "bcrypt:a:b", "scrypt:abc:zz"]) {
    assert.equal(verifyPassword("anything", bad), false, `should reject ${JSON.stringify(bad)}`);
  }
});

test("hashPassword salts, so the same password never yields the same hash", () => {
  assert.notEqual(hashPassword("same"), hashPassword("same"));
});

test("session token is bound to the hash, so rotating it invalidates old cookies", () => {
  const first = hashPassword("pw");
  const second = hashPassword("pw");
  assert.equal(tokenFor(first), tokenFor(first));
  assert.notEqual(tokenFor(first), tokenFor(second));
  assert.equal(constantTimeEquals(tokenFor(first), tokenFor(second)), false);
  assert.equal(constantTimeEquals(tokenFor(first), tokenFor(first)), true);
});

test("locked links never expose their URL or hash to the client", () => {
  const [open, locked] = toPublicLinks([
    { id: "a", label: "Open", url: "https://example.com/a", note: "" },
    { id: "b", label: "Secret", url: "https://example.com/b", note: "", passwordHash: "scrypt:x:y" },
  ]);

  assert.equal(open.locked, false);
  assert.equal(open.url, "https://example.com/a");

  assert.equal(locked.locked, true);
  assert.equal("url" in locked, false);
  assert.equal(JSON.stringify(locked).includes("example.com/b"), false);
  assert.equal(JSON.stringify(locked).includes("scrypt"), false);
});
