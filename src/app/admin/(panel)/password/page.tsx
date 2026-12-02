import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Ganti password" };

export default async function PasswordPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-semibold">Ganti password</h1>
      <PasswordForm />
    </div>
  );
}
