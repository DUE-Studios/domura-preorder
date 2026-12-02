import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, inArray, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { batchPhase, PHASE_LABEL } from "@/lib/batches";
import { PAID_STATUSES } from "@/lib/status";
import { formatDate, rupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Batch PO" };

export default async function BatchesPage() {
  await requireAdmin();
  const batches = await db.select().from(schema.batches).orderBy(desc(schema.batches.openAt));
  const [products, paid] = await Promise.all([
    db.select({ batchId: schema.products.batchId, n: count() }).from(schema.products).groupBy(schema.products.batchId),
    db
      .select({ batchId: schema.orders.batchId, n: count(), sum: sql<number>`coalesce(sum(${schema.orders.total}),0)::int` })
      .from(schema.orders)
      .where(inArray(schema.orders.status, PAID_STATUSES))
      .groupBy(schema.orders.batchId),
  ]);
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Batch PO</h1>
          <p className="mt-1 font-semibold text-ink-500">Satu batch = satu periode pre-order dengan tanggal tutup dan estimasi kirim.</p>
        </div>
        <Link href="/admin/batch/baru" className="btn btn-primary btn-sm">
          <Plus size={16} strokeWidth={2.6} /> Batch baru
        </Link>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {batches.length === 0 ? <p className="font-semibold text-ink-500">Belum ada batch.</p> : null}
        {batches.map((b) => {
          const phase = batchPhase(b);
          const p = products.find((x) => x.batchId === b.id)?.n ?? 0;
          const o = paid.find((x) => x.batchId === b.id);
          return (
            <Link key={b.id} href={`/admin/batch/${b.id}`} className="card block p-5 transition hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-lg font-semibold leading-tight">{b.name}</p>
                <span className={`chip flex-none ${phase === "open" ? "bg-orange-400" : phase === "draft" ? "bg-cream-200" : "bg-khaki-300"}`}>{PHASE_LABEL[phase]}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="font-bold text-ink-500">Buka</dt><dd className="font-extrabold">{formatDate(b.openAt)}</dd></div>
                <div><dt className="font-bold text-ink-500">Tutup</dt><dd className="font-extrabold">{formatDate(b.closeAt)}</dd></div>
                <div><dt className="font-bold text-ink-500">Produk</dt><dd className="font-extrabold">{p}</dd></div>
                <div><dt className="font-bold text-ink-500">Lunas</dt><dd className="font-extrabold">{o?.n ?? 0} · {rupiah(o?.sum ?? 0)}</dd></div>
              </dl>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
