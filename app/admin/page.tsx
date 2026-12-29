import type { Metadata } from "next";
import { AdminEditor, type EditorState } from "@/components/admin-editor";
import { AdminLogin } from "@/components/admin-login";
import { PageFrame } from "@/components/page-frame";
import { adminHash, isAdmin } from "@/lib/auth";
import { readData } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authed = await isAdmin();

  if (!authed) {
    return (
      <PageFrame
        eyebrow="Restricted"
        title="Admin"
        intro="Sign in to edit the index. Everything else on this site is public."
      >
        <AdminLogin configured={adminHash() !== null} />
      </PageFrame>
    );
  }

  const data = await readData();
  const initial: EditorState = {
    now: new Date().toISOString(),
    name: data.name,
    role: data.role,
    location: data.location,
    bio: data.bio,
    links: data.links.map((l) => ({
      id: l.id,
      label: l.label,
      url: l.url,
      note: l.note,
      hasPassword: Boolean(l.passwordHash),
      newPassword: "",
      removePassword: false,
      expiresAt: l.expiresAt ?? "",
      archived: Boolean(l.archived),
      hidden: Boolean(l.hidden),
    })),
  };

  return (
    <PageFrame
      eyebrow="Signed in"
      title="Admin"
      intro="Changes publish straight to Blob storage. No redeploy needed."
    >
      <AdminEditor initial={initial} />
    </PageFrame>
  );
}
