import { get, put } from "@vercel/blob";
import type { StoredLink } from "@/lib/links";

const PATHNAME = "site-data.json";

/** When passwordHash is set, the URL is withheld until a visitor proves the password. */
export type LinkItem = StoredLink;

export type SiteData = {
  name: string;
  role: string;
  location: string;
  bio: string;
  links: LinkItem[];
  updatedAt: string;
};

/** Shown before the admin has saved anything. Deliberately neutral placeholders. */
export const SEED: SiteData = {
  name: "Navneet Singh Negi",
  role: "Engineer",
  location: "Delhi, India",
  bio: "Placeholder bio. Replace this from the admin panel.",
  links: [
    { id: "github", label: "GitHub", url: "https://github.com/navneetsn18", note: "Code" },
    { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/", note: "Work history" },
    { id: "email", label: "Email", url: "mailto:navneetsn18@gmail.com", note: "Direct" },
  ],
  updatedAt: new Date(0).toISOString(),
};

function isSiteData(value: unknown): value is SiteData {
  if (typeof value !== "object" || value === null) return false;
  const d = value as Partial<SiteData>;
  return typeof d.name === "string" && Array.isArray(d.links);
}

export async function readData(): Promise<SiteData> {
  // Without a store configured (fresh clone, local dev) the seed keeps the site renderable.
  if (!process.env.BLOB_READ_WRITE_TOKEN) return SEED;
  try {
    const result = await get(PATHNAME, { access: "private", useCache: false });
    if (!result?.stream) return SEED;
    const parsed: unknown = JSON.parse(
      await new Response(result.stream).text(),
    );
    return isSiteData(parsed) ? { ...SEED, ...parsed } : SEED;
  } catch {
    // A missing blob throws on first run; the seed is the correct answer either way.
    return SEED;
  }
}

export async function writeData(data: SiteData): Promise<void> {
  await put(PATHNAME, JSON.stringify(data, null, 2), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}
