import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import { SetupForm } from "./form";

export const metadata: Metadata = { title: "Setup admin", robots: { index: false } };

export default async function SetupPage() {
  const [{ n }] = await db.select({ n: count() }).from(schema.admins);
  if (n > 0) redirect("/admin/masuk");
  return (
    <div className="grid min-h-dvh place-items-center bg-cream-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-semibold">Buat akun Owner</h1>
          <p className="mt-1 font-semibold text-ink-500">
            Halaman ini hanya muncul sekali, sebelum ada admin. Setelah akun dibuat, halaman ini tertutup.
          </p>
        </div>
        <SetupForm />
      </div>
    </div>
  );
}
