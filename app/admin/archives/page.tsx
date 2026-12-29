import type { Metadata } from "next";
import { AdminArchives, type ArchivedLinkItem } from "@/components/admin-archives";
import { AdminLogin } from "@/components/admin-login";
import { PageFrame } from "@/components/page-frame";
import { adminHash, isAdmin } from "@/lib/auth";
import { isLinkArchived } from "@/lib/links";
import { readData } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Archives · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminArchivesPage() {
  const authed = await isAdmin();

  if (!authed) {
    return (
      <PageFrame
        eyebrow="Restricted"
        title="Archives"
        intro="Sign in to view and restore archived links."
      >
        <AdminLogin configured={adminHash() !== null} />
      </PageFrame>
    );
  }

  const now = new Date();
  const data = await readData();
  const archived: ArchivedLinkItem[] = data.links
    .filter((l) => isLinkArchived(l, now))
    .map((l) => ({
      id: l.id,
      label: l.label,
      url: l.url,
      note: l.note,
      locked: Boolean(l.passwordHash),
      hidden: Boolean(l.hidden),
      expiresAt: l.expiresAt ?? "",
    }));

  return (
    <PageFrame
      eyebrow="Signed in"
      title="Archives"
      intro="Expired and archived links are kept here. Unarchiving restores a link to the active index."
    >
      <AdminArchives initial={archived} nowIso={now.toISOString()} />
    </PageFrame>
  );
}
