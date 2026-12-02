import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { toggleStaff } from "@/actions/admin-staff";
import { formatDate } from "@/lib/format";
import { cx } from "@/components/ui";
import { AddStaffForm } from "./add-staff-form";

export const metadata: Metadata = { title: "Staf" };

export default async function StaffPage() {
  const me = await requireAdmin("owner");
  const admins = await db.select().from(schema.admins).orderBy(asc(schema.admins.createdAt));
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-semibold">Staf</h1>
      <p className="mt-1 font-semibold text-ink-500">Staf bisa mengelola batch, produk, dan pesanan. Rekening, pengaturan, dan staf hanya untuk Owner.</p>
      <ul className="mt-6 space-y-3">
        {admins.map((a) => (
          <li key={a.id} className={cx("card flex flex-wrap items-center gap-3 p-4", !a.isActive && "opacity-60")}>
            <div className="mr-auto">
              <p className="font-display text-lg font-semibold">
                {a.name} {a.id === me.id ? <span className="chip ml-1 bg-khaki-300">Kamu</span> : null}
              </p>
              <p className="text-sm font-semibold text-ink-500">
                {a.email} · {a.role === "owner" ? "Owner" : "Staf"} · sejak {formatDate(a.createdAt)}
                {a.isActive ? "" : " · nonaktif"}
              </p>
            </div>
            {a.id !== me.id ? (
              <form action={toggleStaff}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="active" value={a.isActive ? "0" : "1"} />
                <button className="btn btn-cream btn-sm" type="submit">{a.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
      <section className="card mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Tambah admin</h2>
        <AddStaffForm />
      </section>
    </div>
  );
}
