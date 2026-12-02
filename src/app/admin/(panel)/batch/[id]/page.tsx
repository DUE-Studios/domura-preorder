import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, Download } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { batchPhase, PHASE_LABEL } from "@/lib/batches";
import { batchRekap } from "@/lib/rekap";
import { rupiah, toWibInput } from "@/lib/format";
import { closeBatchNow, deleteBatch } from "@/actions/admin-batches";
import { Notice } from "@/components/ui";
import { BatchForm } from "./batch-form";

export const metadata: Metadata = { title: "Batch" };

export default async function BatchPage({ params, searchParams }: PageProps<"/admin/batch/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "baru";
  const batch = isNew
    ? null
    : Number.isInteger(Number(id))
      ? (await db.select().from(schema.batches).where(eq(schema.batches.id, Number(id))))[0]
      : undefined;
  if (!isNew && !batch) notFound();

  const now = new Date();
  const defaults = batch
    ? {
        id: batch.id,
        name: batch.name,
        description: batch.description,
        status: batch.status,
        openAt: toWibInput(batch.openAt),
        closeAt: toWibInput(batch.closeAt),
        shipEstimate: toWibInput(batch.shipEstimate).slice(0, 10),
      }
    : {
        id: 0,
        name: "",
        description: "",
        status: "draft" as const,
        openAt: toWibInput(now),
        closeAt: toWibInput(new Date(now.getTime() + 14 * 86400_000)),
        shipEstimate: toWibInput(new Date(now.getTime() + 45 * 86400_000)).slice(0, 10),
      };
  const phase = batch ? batchPhase(batch) : null;
  const [rekap, products] = batch
    ? await Promise.all([
        batchRekap(batch.id),
        db.select().from(schema.products).where(eq(schema.products.batchId, batch.id)).orderBy(asc(schema.products.sortOrder)),
      ])
    : [[], []];

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/batch" className="btn btn-ghost -ml-3 mb-2">
        <ArrowLeft size={18} strokeWidth={2.6} /> Batch
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{batch ? batch.name : "Batch baru"}</h1>
        {phase ? <span className={`chip ${phase === "open" ? "bg-orange-400" : "bg-khaki-300"}`}>{PHASE_LABEL[phase]}</span> : null}
      </div>
      {sp.baru ? <Notice tone="good" className="mt-4">Batch dibuat. Sekarang tambahkan produk ke batch ini dari menu Produk.</Notice> : null}
      {sp.err === "ada-pesanan" ? <Notice tone="bad" className="mt-4">Batch yang sudah punya pesanan tidak bisa dihapus. Ubah statusnya jadi Selesai.</Notice> : null}

      <BatchForm defaults={defaults} />

      {batch ? (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {phase === "open" ? (
              <form action={closeBatchNow}>
                <input type="hidden" name="id" value={batch.id} />
                <button className="btn btn-cream btn-sm" type="submit">Tutup PO sekarang</button>
              </form>
            ) : null}
            {admin.role === "owner" ? (
              <form action={deleteBatch}>
                <input type="hidden" name="id" value={batch.id} />
                <button className="btn btn-ghost btn-sm text-berry-600" type="submit">Hapus batch</button>
              </form>
            ) : null}
          </div>

          <section className="card mt-8 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-line bg-cream-200 px-5 py-3">
              <div>
                <h2 className="text-lg font-semibold">Rekap untuk supplier</h2>
                <p className="text-sm font-semibold text-ink-500">Lunas = siap dipesan. Menunggu = belum dibayar/diverifikasi.</p>
              </div>
              <div className="flex gap-2">
                <a className="btn btn-cream btn-sm" href={`/api/admin/export?type=rekap&batch=${batch.id}`}><Download size={16} /> Rekap CSV</a>
                <a className="btn btn-cream btn-sm" href={`/api/admin/export?type=orders&batch=${batch.id}`}><Download size={16} /> Pesanan CSV</a>
              </div>
            </div>
            {rekap.length === 0 ? (
              <p className="px-5 py-6 font-semibold text-ink-500">Belum ada pesanan di batch ini.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wider text-ink-700">
                    <tr className="border-b-2 border-line">
                      <th className="px-5 py-2.5">Produk</th>
                      <th className="px-5 py-2.5">Varian</th>
                      <th className="px-5 py-2.5 text-right">Lunas</th>
                      <th className="px-5 py-2.5 text-right">Menunggu</th>
                      <th className="px-5 py-2.5 text-right">Nilai lunas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-line/50">
                    {rekap.map((r) => (
                      <tr key={`${r.productName}-${r.variantName}-${r.variantId}`}>
                        <td className="px-5 py-2.5 font-bold">{r.productName}</td>
                        <td className="px-5 py-2.5 font-semibold">{r.variantName}</td>
                        <td className="px-5 py-2.5 text-right font-display text-base font-semibold tabular-nums">{r.paidQty}</td>
                        <td className="px-5 py-2.5 text-right font-display text-base tabular-nums text-ink-500">{r.openQty}</td>
                        <td className="px-5 py-2.5 text-right font-semibold">{rupiah(r.paidAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card mt-6 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Produk di batch ini ({products.length})</h2>
              <Link href={`/admin/produk/baru?batch=${batch.id}`} className="btn btn-cream btn-sm">Tambah produk</Link>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {products.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/produk/${p.id}`} className="chip border-2 border-line bg-cream-100 py-1.5 hover:border-ink-300">
                    {p.name}{p.isActive ? "" : " (nonaktif)"}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </div>
  );
}
