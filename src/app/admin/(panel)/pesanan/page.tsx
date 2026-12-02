import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, desc } from "drizzle-orm";
import { Download, Search } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/orders";
import { orderFilters } from "@/lib/admin-queries";
import { STATUS_LABEL } from "@/lib/status";
import { displayPhone, formatDateTime, rupiah } from "@/lib/format";
import { StatusPill, cx } from "@/components/ui";
import type { OrderStatus } from "@/db/schema";

export const metadata: Metadata = { title: "Pesanan" };
const PAGE = 40;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/pesanan">) {
  await requireAdmin();
  const sp = await searchParams;
  await expireOverdueOrders();
  const { status, batch, q, where } = orderFilters(sp);
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const [rows, [{ n: total }], batches] = await Promise.all([
    db
      .select()
      .from(schema.orders)
      .where(where)
      .orderBy(desc(schema.orders.createdAt))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ n: count() }).from(schema.orders).where(where),
    db.select({ id: schema.batches.id, name: schema.batches.name }).from(schema.batches).orderBy(asc(schema.batches.openAt)),
  ]);
  const qs = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged = { status, batch: batch ? String(batch) : null, q: q || null, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  const tabs: (OrderStatus | null)[] = [null, "awaiting_verification", "pending_payment", "paid", "processing", "shipped", "completed", "expired", "cancelled"];
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Pesanan</h1>
          <p className="mt-1 font-semibold text-ink-500">{total} pesanan{status ? ` · ${STATUS_LABEL[status]}` : ""}</p>
        </div>
        <a href={`/api/admin/export${qs({ type: "orders" })}`} className="btn btn-cream btn-sm">
          <Download size={16} /> Export CSV
        </a>
      </div>

      <form className="mt-5 flex flex-col gap-2 sm:flex-row" method="get">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
          <input name="q" defaultValue={q} className="field pl-10" placeholder="Cari kode, nama, nomor WA, atau nominal transfer (mis. 185157)" />
        </div>
        <select name="batch" defaultValue={batch ? String(batch) : ""} className="field sm:w-56">
          <option value="">Semua batch</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <button className="btn btn-primary" type="submit">Cari</button>
      </form>

      <nav className="hide-scrollbar -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <Link
            key={t ?? "all"}
            href={`/admin/pesanan${qs({ status: t, page: null })}`}
            className={cx(
              "flex-none rounded-xl border-2 px-3.5 py-1.5 text-sm font-bold",
              status === t ? "border-ink-900 bg-orange-400" : "border-transparent bg-cream-200 hover:bg-khaki-200",
            )}
          >
            {t ? STATUS_LABEL[t] : "Semua"}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="card mt-5 px-5 py-10 text-center font-semibold text-ink-500">Tidak ada pesanan yang cocok.</p>
      ) : (
        <>
          {/* mobile cards */}
          <ul className="mt-4 space-y-2 md:hidden">
            {rows.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/pesanan/${o.id}`} className="card block p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-semibold">{o.code}</p>
                    <StatusPill status={o.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink-500">{o.customerName} · {displayPhone(o.customerPhone)}</p>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-ink-500">{formatDateTime(o.createdAt)}</span>
                    <span className="font-display text-base font-semibold tabular-nums">{rupiah(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {/* desktop table */}
          <div className="card mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b-2 border-line bg-cream-200 text-xs uppercase tracking-wider text-ink-700">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Pembeli</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Dibuat</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-line/50">
                {rows.map((o) => (
                  <tr key={o.id} className="hover:bg-cream-100">
                    <td className="px-4 py-3">
                      <Link href={`/admin/pesanan/${o.id}`} className="font-display font-semibold underline-offset-4 hover:underline">{o.code}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold">{o.customerName}</p>
                      <p className="font-semibold text-ink-500">{displayPhone(o.customerPhone)}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{o.batchName}</td>
                    <td className="px-4 py-3 text-right font-display text-base font-semibold tabular-nums">{rupiah(o.total)}</td>
                    <td className="px-4 py-3"><StatusPill status={o.status} /></td>
                    <td className="px-4 py-3 font-semibold text-ink-500">{formatDateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 ? (
            <div className="mt-4 flex items-center justify-center gap-3 font-bold">
              {page > 1 ? <Link className="btn btn-cream btn-sm" href={`/admin/pesanan${qs({ page: String(page - 1) })}`}>Sebelumnya</Link> : null}
              <span>Hal. {page} / {pages}</span>
              {page < pages ? <Link className="btn btn-cream btn-sm" href={`/admin/pesanan${qs({ page: String(page + 1) })}`}>Berikutnya</Link> : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
