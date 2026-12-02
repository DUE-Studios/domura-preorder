import Link from "next/link";
import { and, asc, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/orders";
import { storeReadiness } from "@/lib/readiness";
import { batchPhase, PHASE_LABEL } from "@/lib/batches";
import { PAID_STATUSES, STATUS_LABEL } from "@/lib/status";
import { formatDateTime, rupiah, formatDate } from "@/lib/format";
import { Notice } from "@/components/ui";
import type { OrderStatus } from "@/db/schema";

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  await expireOverdueOrders();
  const [readiness, statusCounts, awaiting, batches] = await Promise.all([
    storeReadiness(),
    db.select({ status: schema.orders.status, n: count() }).from(schema.orders).groupBy(schema.orders.status),
    db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.status, "awaiting_verification"))
      .orderBy(asc(schema.orders.waClickedAt))
      .limit(6),
    db.select().from(schema.batches).where(ne(schema.batches.status, "draft")).orderBy(desc(schema.batches.closeAt)).limit(6),
  ]);
  const batchIds = batches.map((b) => b.id);
  const revenue = batchIds.length
    ? await db
        .select({
          batchId: schema.orders.batchId,
          paid: sql<number>`coalesce(sum(${schema.orders.total}), 0)::int`,
          orders: count(),
        })
        .from(schema.orders)
        .where(and(inArray(schema.orders.batchId, batchIds), inArray(schema.orders.status, PAID_STATUSES)))
        .groupBy(schema.orders.batchId)
    : [];
  const byStatus = new Map(statusCounts.map((s) => [s.status, s.n]));
  const tiles: OrderStatus[] = ["awaiting_verification", "pending_payment", "paid", "processing", "shipped"];

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-semibold">Ringkasan</h1>
      <p className="mt-1 font-semibold text-ink-500">Halo {admin.name.split(" ")[0]}, ini kondisi toko sekarang.</p>

      {sp.err === "owner" ? <Notice tone="warn" className="mt-4">Halaman itu khusus Owner.</Notice> : null}
      {!readiness.ready ? (
        <Notice tone="warn" className="mt-4">
          Toko belum bisa menerima pesanan: {readiness.missing.join(" dan ")} belum diatur.{" "}
          {admin.role === "owner" ? (
            <Link href="/admin/pengaturan" className="underline underline-offset-4">Lengkapi di Pengaturan</Link>
          ) : (
            "Minta Owner melengkapinya di Pengaturan."
          )}
        </Notice>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((s, i) => (
          <Link
            key={s}
            href={`/admin/pesanan?status=${s}`}
            className={`rounded-2xl border-2 p-4 transition hover:-translate-y-0.5 ${i === 0 ? "border-ink-900 bg-orange-400 shadow-[0_3px_0_0_#4a2c1a]" : "border-line bg-cream-50"}`}
          >
            <p className="text-sm font-bold">{STATUS_LABEL[s]}</p>
            <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{byStatus.get(s) ?? 0}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b-2 border-line bg-cream-200 px-5 py-3">
            <h2 className="text-lg font-semibold">Menunggu verifikasi</h2>
            <Link href="/admin/pesanan?status=awaiting_verification" className="text-sm font-bold underline underline-offset-4">Semua</Link>
          </div>
          {awaiting.length === 0 ? (
            <p className="px-5 py-6 font-semibold text-ink-500">Tidak ada bukti bayar yang menunggu. Mantap.</p>
          ) : (
            <ul className="divide-y-2 divide-line/60">
              {awaiting.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/pesanan/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-cream-100">
                    <div className="mr-auto">
                      <p className="font-display font-semibold">{o.code}</p>
                      <p className="text-sm font-semibold text-ink-500">{o.customerName} · WA dibuka {o.waClickedAt ? formatDateTime(o.waClickedAt) : "-"}</p>
                    </div>
                    <p className="font-display text-lg font-semibold tabular-nums">{rupiah(o.total)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b-2 border-line bg-cream-200 px-5 py-3">
            <h2 className="text-lg font-semibold">Batch</h2>
            <Link href="/admin/batch" className="text-sm font-bold underline underline-offset-4">Kelola</Link>
          </div>
          {batches.length === 0 ? (
            <p className="px-5 py-6 font-semibold text-ink-500">Belum ada batch aktif.</p>
          ) : (
            <ul className="divide-y-2 divide-line/60">
              {batches.map((b) => {
                const r = revenue.find((x) => x.batchId === b.id);
                const phase = batchPhase(b);
                return (
                  <li key={b.id}>
                    <Link href={`/admin/batch/${b.id}`} className="block px-5 py-3 hover:bg-cream-100">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-display font-semibold">{b.name}</p>
                        <span className={`chip ${phase === "open" ? "bg-orange-400" : "bg-khaki-300"}`}>{PHASE_LABEL[phase]}</span>
                      </div>
                      <p className="text-sm font-semibold text-ink-500">
                        Tutup {formatDate(b.closeAt)} · {r?.orders ?? 0} lunas · {rupiah(r?.paid ?? 0)}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {awaiting.length ? (
        <p className="mt-6 text-sm font-semibold text-ink-500">
          Tip: cari pesanan berdasarkan nominal transfer di halaman Pesanan — kode unik membuat setiap total berbeda.
        </p>
      ) : null}
    </div>
  );
}
