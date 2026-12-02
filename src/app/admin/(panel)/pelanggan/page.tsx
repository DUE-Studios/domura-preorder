import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, ilike, or, sql } from "drizzle-orm";
import { Search } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { PAID_STATUSES } from "@/lib/status";
import { displayPhone, formatDate, rupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Pelanggan" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/pelanggan">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const digits = q.replace(/\D/g, "").replace(/^0/, "");
  const where = q
    ? or(ilike(schema.orders.customerName, like), ...(digits.length >= 4 ? [ilike(schema.orders.customerPhone, `%${digits}%`)] : []))
    : undefined;
  const paidList = sql.raw(PAID_STATUSES.map((s) => `'${s}'`).join(","));
  const [rows, [{ n: accounts }]] = await Promise.all([
    db
      .select({
        phone: schema.orders.customerPhone,
        name: sql<string>`(array_agg(${schema.orders.customerName} order by ${schema.orders.createdAt} desc))[1]`,
        email: sql<string | null>`(array_agg(${schema.orders.customerEmail} order by ${schema.orders.createdAt} desc) filter (where ${schema.orders.customerEmail} is not null))[1]`,
        orders: count(),
        paidOrders: sql<number>`count(*) filter (where ${schema.orders.status} in (${paidList}))::int`,
        spent: sql<number>`coalesce(sum(${schema.orders.total}) filter (where ${schema.orders.status} in (${paidList})),0)::int`,
        last: sql<Date>`max(${schema.orders.createdAt})`,
        registered: sql<boolean>`bool_or(${schema.orders.customerId} is not null)`,
      })
      .from(schema.orders)
      .where(where)
      .groupBy(schema.orders.customerPhone)
      .orderBy(desc(sql`max(${schema.orders.createdAt})`))
      .limit(200),
    db.select({ n: count() }).from(schema.customers),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-semibold">Pelanggan</h1>
      <p className="mt-1 font-semibold text-ink-500">
        Dikelompokkan per nomor WA (termasuk pembeli tamu). {accounts} akun terdaftar.
      </p>
      <form className="mt-5 flex gap-2" method="get">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
          <input name="q" defaultValue={q} className="field pl-10" placeholder="Cari nama atau nomor WA" />
        </div>
        <button className="btn btn-primary" type="submit">Cari</button>
      </form>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b-2 border-line bg-cream-200 text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Pembeli</th>
              <th className="px-4 py-3">Kontak</th>
              <th className="px-4 py-3 text-right">Pesanan</th>
              <th className="px-4 py-3 text-right">Total belanja</th>
              <th className="px-4 py-3">Terakhir</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-line/50">
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center font-semibold text-ink-500">Belum ada pelanggan.</td></tr>
            ) : null}
            {rows.map((r) => (
              <tr key={r.phone} className="hover:bg-cream-100">
                <td className="px-4 py-3">
                  <p className="font-bold">{r.name}</p>
                  <p className="text-xs font-bold text-ink-500">{r.registered ? "Akun terdaftar" : "Tamu"}</p>
                </td>
                <td className="px-4 py-3 font-semibold">
                  <a className="underline-offset-4 hover:underline" href={`https://wa.me/${r.phone}`} target="_blank" rel="noreferrer">{displayPhone(r.phone)}</a>
                  {r.email ? <p className="text-ink-500">{r.email}</p> : null}
                </td>
                <td className="px-4 py-3 text-right font-semibold">
                  <Link className="underline-offset-4 hover:underline" href={`/admin/pesanan?q=${r.phone}`}>{r.paidOrders} lunas / {r.orders}</Link>
                </td>
                <td className="px-4 py-3 text-right font-bold">{rupiah(r.spent)}</td>
                <td className="px-4 py-3 font-semibold text-ink-500">{formatDate(r.last)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
