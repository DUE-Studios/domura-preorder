import type { Metadata } from "next";
import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { ExternalLink, KeyRound, LogOut } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { adminLogout } from "@/actions/admin-auth";
import { AdminSidebar } from "@/components/admin-nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const [settings, [{ n }]] = await Promise.all([
    getSettings(),
    db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.status, "awaiting_verification")),
  ]);
  const footer = (
    <div className="space-y-2 border-t-2 border-line pt-4 text-sm">
      <Link href="/" target="_blank" className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-bold hover:bg-cream-200">
        <ExternalLink size={16} /> Lihat toko
      </Link>
      <div className="px-2">
        <p className="font-extrabold">{admin.name}</p>
        <p className="font-semibold text-ink-500">{admin.role === "owner" ? "Owner" : "Staf"} · {admin.email}</p>
      </div>
      <Link href="/admin/password" className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-bold hover:bg-cream-200">
        <KeyRound size={16} /> Ganti password
      </Link>
      <form action={adminLogout}>
        <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 font-bold hover:bg-cream-200" type="submit">
          <LogOut size={16} /> Keluar
        </button>
      </form>
    </div>
  );
  return (
    <div className="flex min-h-dvh flex-col bg-cream-100 lg:flex-row">
      <AdminSidebar isOwner={admin.role === "owner"} badge={n} footer={footer} brand={settings.storeName} />
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">{children}</div>
    </div>
  );
}
