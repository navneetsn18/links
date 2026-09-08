export type StoredLink = {
  id: string;
  label: string;
  url: string;
  note: string;
  passwordHash?: string;
};

export type PublicLink = {
  id: string;
  label: string;
  note: string;
  /** Absent while the link is locked. */
  url?: string;
  locked: boolean;
};

/** Strips the URL and hash from locked links so neither reaches the client. */
export function toPublicLinks(links: StoredLink[]): PublicLink[] {
  return links.map((link) => ({
    id: link.id,
    label: link.label,
    note: link.note,
    locked: Boolean(link.passwordHash),
    ...(link.passwordHash ? {} : { url: link.url }),
  }));
}
