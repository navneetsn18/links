# Index

A personal link page. Public index, private admin, optional per-link passwords.

## Pages

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | The link index. Locked entries show a password prompt instead of a URL. |
| `/admin` | Password | Edit identity, links, ordering and per-link passwords. |
| `/hash-gen` | Public | Turns a password into the `ADMIN_PASSWORD_HASH` value. |

## How access works

`ADMIN_PASSWORD_HASH` holds a scrypt hash in the form `scrypt:<salt>:<key>`.
Signing in verifies the typed password against it and sets an httpOnly cookie
containing an HMAC keyed by that hash, so the cookie is only derivable on the
server and rotating the hash invalidates every existing session.

Per-link passwords are hashed the same way. A locked link's URL is stripped on
the server before the page renders, so it is never present in the HTML.

The hash generator is public on purpose: a hash grants no access by itself, and
only someone who can set environment variables on the project can make one count.

## Setup

1. `npm install`
2. Create a Vercel Blob store and link it to the project.
3. `vercel env pull .env.local`
4. Visit `/hash-gen`, generate a hash, add it as `ADMIN_PASSWORD_HASH`.
5. `npm run dev`

Without `BLOB_READ_WRITE_TOKEN` the site renders seed content and saving is
disabled, which keeps a fresh clone runnable.

## Storage

All site content lives in one private Blob object, `site-data.json`. Private
access means the secret URLs and password hashes are not readable over a public
blob URL. Admin saves overwrite it directly, so edits are live without a redeploy.

## Stack

Next.js App Router, Tailwind v4, shadcn/ui, Vercel Blob, scrypt from `node:crypto`.
