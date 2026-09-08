import type { Metadata } from "next";
import { HashForm } from "@/components/hash-form";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = {
  title: "Hash generator",
  robots: { index: false, follow: false },
};

export default function HashGenPage() {
  return (
    <PageFrame
      eyebrow="Utility"
      title="Hash generator"
      intro="Turns a password into a scrypt hash for the ADMIN_PASSWORD_HASH environment variable. The hash alone grants no access, so this page is safe to leave public."
    >
      <HashForm />
    </PageFrame>
  );
}
