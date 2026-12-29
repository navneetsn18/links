export type StoredLink = {
  id: string;
  label: string;
  url: string;
  note: string;
  passwordHash?: string;
  expiresAt?: string;
  archived?: boolean;
  hidden?: boolean;
};

export type PublicLink = {
  id: string;
  label: string;
  note: string;
  /** Absent while the link is locked. */
  url?: string;
  locked: boolean;
};

/** Returns true when a link's expiry timestamp has passed. */
export function isLinkExpired(
  link: Pick<StoredLink, "expiresAt">,
  now: Date = new Date(),
): boolean {
  if (!link.expiresAt) return false;
  const expiry = new Date(link.expiresAt).getTime();
  return !Number.isNaN(expiry) && expiry <= now.getTime();
}

/** Returns true when a link is manually archived or past its expiry timestamp. */
export function isLinkArchived(
  link: Pick<StoredLink, "archived" | "expiresAt">,
  now: Date = new Date(),
): boolean {
  return Boolean(link.archived) || isLinkExpired(link, now);
}

/** Strips hidden, archived, and expired links, and strips URL and hash from locked links. */
export function toPublicLinks(
  links: StoredLink[],
  now: Date = new Date(),
): PublicLink[] {
  return links
    .filter((link) => !link.hidden && !isLinkArchived(link, now))
    .map((link) => ({
      id: link.id,
      label: link.label,
      note: link.note,
      locked: Boolean(link.passwordHash),
      ...(link.passwordHash ? {} : { url: link.url }),
    }));
}
