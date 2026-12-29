"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  adminHash,
  createSession,
  destroySession,
  hashPassword,
  isAdmin,
  rateLimit,
  verifyPassword,
} from "@/lib/auth";
import { isLinkArchived, isLinkExpired } from "@/lib/links";
import { readData, writeData, type LinkItem, type SiteData } from "@/lib/site-data";

async function clientKey(scope: string): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for") ?? "local";
  return `${scope}:${forwarded.split(",")[0].trim()}`;
}

export type ActionState = { error?: string; ok?: boolean };

export async function login(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const hash = adminHash();
  if (!hash) {
    return { error: "ADMIN_PASSWORD_HASH is not set on this deployment." };
  }
  if (!rateLimit(await clientKey("login"))) {
    return { error: "Too many attempts. Wait a minute and try again." };
  }
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Enter the admin password." };
  if (!verifyPassword(password, hash)) return { error: "Incorrect password." };
  await createSession(hash);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  revalidatePath("/admin");
}

/** What the admin editor sends per row. Existing hashes are preserved unless changed. */
export type LinkDraft = {
  id: string;
  label: string;
  url: string;
  note: string;
  newPassword: string;
  removePassword: boolean;
  expiresAt: string;
  archived: boolean;
  hidden: boolean;
};

export type SiteDraft = {
  name: string;
  role: string;
  location: string;
  bio: string;
  links: LinkDraft[];
};

export async function saveSite(draft: SiteDraft): Promise<ActionState> {
  if (!(await isAdmin())) return { error: "Not signed in." };

  const name = draft.name.trim();
  if (!name) return { error: "Name cannot be empty." };

  const existing = await readData();
  const previous = new Map(existing.links.map((l) => [l.id, l]));
  const seen = new Set<string>();
  const links: LinkItem[] = [];

  for (const row of draft.links) {
    const label = row.label.trim();
    const url = row.url.trim();
    if (!label || !url) return { error: "Every link needs a label and a URL." };
    if (!/^(https?:|mailto:|tel:)/i.test(url)) {
      return { error: `"${label}" must start with https://, mailto: or tel:` };
    }
    const id = row.id.trim() || crypto.randomUUID();
    if (seen.has(id)) return { error: "Duplicate link id." };
    seen.add(id);

    const prior = previous.get(id);
    const newPassword = row.newPassword.trim();
    const passwordHash = row.removePassword
      ? undefined
      : newPassword
        ? hashPassword(newPassword)
        : prior?.passwordHash;

    const rawExpiry = row.expiresAt.trim();
    let expiresAt: string | undefined;
    if (rawExpiry) {
      const parsed = new Date(rawExpiry);
      if (Number.isNaN(parsed.getTime())) {
        return { error: `"${label}" has an invalid expiry date.` };
      }
      expiresAt = parsed.toISOString();
    }

    links.push({
      id,
      label,
      url,
      note: row.note.trim(),
      ...(passwordHash ? { passwordHash } : {}),
      ...(expiresAt ? { expiresAt } : {}),
      ...(row.archived ? { archived: true } : {}),
      ...(row.hidden ? { hidden: true } : {}),
    });
  }

  const data: SiteData = {
    name,
    role: draft.role.trim(),
    location: draft.location.trim(),
    bio: draft.bio.trim(),
    links,
    updatedAt: new Date().toISOString(),
  };

  try {
    await writeData(data);
  } catch {
    return { error: "Could not write to Blob storage. Check BLOB_READ_WRITE_TOKEN." };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/archives");
  return { ok: true };
}

export async function unarchiveLinkAction(id: string): Promise<ActionState> {
  if (!(await isAdmin())) return { error: "Not signed in." };

  const data = await readData();
  const target = data.links.find((l) => l.id === id);
  if (!target) return { error: "Link not found." };

  const expired = isLinkExpired(target);
  const nextLinks = data.links.map((l) => {
    if (l.id !== id) return l;
    const copy = { ...l };
    delete copy.archived;
    if (expired) delete copy.expiresAt;
    return copy;
  });

  try {
    await writeData({
      ...data,
      links: nextLinks,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return { error: "Could not write to Blob storage. Check BLOB_READ_WRITE_TOKEN." };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/archives");
  return { ok: true };
}

export async function deleteArchivedLinkAction(id: string): Promise<ActionState> {
  if (!(await isAdmin())) return { error: "Not signed in." };

  const data = await readData();
  const nextLinks = data.links.filter((l) => l.id !== id);
  if (nextLinks.length === data.links.length) return { error: "Link not found." };

  try {
    await writeData({
      ...data,
      links: nextLinks,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return { error: "Could not write to Blob storage. Check BLOB_READ_WRITE_TOKEN." };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/archives");
  return { ok: true };
}

export type UnlockResult = { url?: string; error?: string };

export async function unlockLink(
  id: string,
  password: string,
): Promise<UnlockResult> {
  if (!rateLimit(await clientKey(`unlock:${id}`))) {
    return { error: "Too many attempts. Wait a minute." };
  }
  const data = await readData();
  const link = data.links.find((l) => l.id === id);
  if (!link?.passwordHash || link.hidden || isLinkArchived(link)) {
    return { error: "No such locked link." };
  }
  if (!verifyPassword(password, link.passwordHash)) {
    return { error: "Incorrect password." };
  }
  return { url: link.url };
}

export async function generateHash(
  _prev: { hash?: string; error?: string },
  formData: FormData,
): Promise<{ hash?: string; error?: string }> {
  if (!rateLimit(await clientKey("hashgen"))) {
    return { error: "Too many attempts. Wait a minute." };
  }
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { error: "Use at least 8 characters." };
  }
  return { hash: hashPassword(password) };
}
