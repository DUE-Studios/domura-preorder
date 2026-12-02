import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminLoginForm } from "./form";

export const metadata: Metadata = { title: "Masuk admin", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  const [{ n }] = await db.select({ n: count() }).from(schema.admins);
  if (n === 0) redirect("/admin/setup");
  const s = await getSettings();
  return (
    <div className="grid min-h-dvh place-items-center bg-cream-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border-2 border-ink-900 bg-orange-400 font-display text-2xl font-bold shadow-[0_3px_0_0_#4a2c1a]">
            {s.storeName.slice(0, 1)}
          </span>
          <h1 className="mt-4 text-3xl font-semibold">Admin {s.storeName}</h1>
          <p className="mt-1 font-semibold text-ink-500">Kelola batch, produk, dan pesanan.</p>
        </div>
        <AdminLoginForm />
      </div>
    </div>
  );
}
