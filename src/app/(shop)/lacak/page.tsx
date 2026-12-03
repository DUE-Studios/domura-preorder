import type { Metadata } from "next";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { expireOverdueOrders } from "@/lib/orders";
import { normalizePhone, formatDate, formatDateTime, rupiah } from "@/lib/format";
import { orderPath } from "@/lib/site-url";
import { DomuSays, Notice, StatusPill } from "@/components/ui";
import { CopyButton } from "@/components/client-ui";

export const metadata: Metadata = { title: "Lacak pesanan" };

export default async function TrackPage({ searchParams }: PageProps<"/lacak">) {
  const sp = await searchParams;
  const kode = typeof sp.kode === "string" ? sp.kode.trim().toUpperCase() : "";
  const wa = typeof sp.wa === "string" ? sp.wa.trim() : "";
  const searched = !!(kode || wa);

  let result: (typeof schema.orders.$inferSelect & { shipEstimate: Date | null; itemCount: number }) | null = null;
  let error: string | null = null;
  if (searched) {
    const phone = normalizePhone(wa);
    if (!kode || !phone) {
      error = "Isi kode pesanan dan nomor WA yang dipakai saat memesan.";
    } else {
      await expireOverdueOrders();
      const [row] = await db
        .select({ order: schema.orders, shipEstimate: schema.batches.shipEstimate })
        .from(schema.orders)
        .leftJoin(schema.batches, eq(schema.batches.id, schema.orders.batchId))
        .where(and(eq(schema.orders.code, kode), eq(schema.orders.customerPhone, phone)));
      if (!row) error = "Pesanan tidak ditemukan. Cek lagi kode dan nomor WA-nya.";
      else {
        const items = await db
          .select({ qty: schema.orderItems.qty })
          .from(schema.orderItems)
          .where(eq(schema.orderItems.orderId, row.order.id));
        result = { ...row.order, shipEstimate: row.shipEstimate, itemCount: items.reduce((s, i) => s + i.qty, 0) };
      }
    }
  }

  return (
    <div className="relative mx-auto max-w-xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="text-[2rem] font-semibold">Lacak pesanan</h1>
      <p className="mt-1 font-semibold text-ink-500">Kode pesanan ada di pesan WhatsApp-mu, formatnya seperti PO-2612-ABCDE.</p>

      <DomuSays pose="thinking" className="relative z-0 -mb-9 mt-4">Masukkan kode pesanan dan nomor WA yang dipakai saat checkout.</DomuSays>
      <form className="card relative z-10 space-y-4 p-5 sm:p-6" method="get">
        <div>
          <label htmlFor="kode" className="field-label">Kode pesanan</label>
          <input id="kode" name="kode" defaultValue={kode} className="field uppercase" placeholder="PO-2612-ABCDE" autoCapitalize="characters" required />
        </div>
        <div>
          <label htmlFor="wa" className="field-label">Nomor WhatsApp</label>
          <input id="wa" name="wa" defaultValue={wa} className="field" inputMode="tel" placeholder="0812xxxxxxxx" required />
        </div>
        <button className="btn btn-primary w-full" type="submit">Lacak</button>
      </form>

      {error ? <Notice tone="bad" className="mt-5">{error}</Notice> : null}

      {result ? (
        <section className="card mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-line bg-cream-200 px-5 py-4">
            <div>
              <p className="font-display text-xl font-semibold">{result.code}</p>
              <p className="text-sm font-bold text-ink-500">{result.batchName}</p>
            </div>
            <StatusPill status={result.status} />
          </div>
          <dl className="grid grid-cols-2 gap-4 px-5 py-4 text-sm">
            <div>
              <dt className="font-bold text-ink-500">Dipesan</dt>
              <dd className="font-extrabold">{formatDateTime(result.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-bold text-ink-500">Total</dt>
              <dd className="font-extrabold">{rupiah(result.total)} · {result.itemCount} barang</dd>
            </div>
            <div>
              <dt className="font-bold text-ink-500">Tujuan</dt>
              <dd className="font-extrabold">{result.district}, {result.city}</dd>
            </div>
            <div>
              <dt className="font-bold text-ink-500">Estimasi kirim</dt>
              <dd className="font-extrabold">{result.shipEstimate ? formatDate(result.shipEstimate) : "-"}</dd>
            </div>
            {result.status === "pending_payment" ? (
              <div className="col-span-2">
                <dt className="font-bold text-ink-500">Batas bayar</dt>
                <dd className="font-extrabold">{formatDateTime(result.paymentDeadline)}</dd>
              </div>
            ) : null}
          </dl>
          {result.trackingNumber ? (
            <div className="mx-5 mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-khaki-200 p-4">
              <div className="mr-auto">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-700">Resi {result.shippingCourier}</p>
                <p className="font-display text-xl font-semibold">{result.trackingNumber}</p>
              </div>
              <CopyButton value={result.trackingNumber} label="Salin resi" />
            </div>
          ) : null}
          {result.status === "pending_payment" || result.status === "awaiting_verification" ? (
            <div className="border-t-2 border-line px-5 py-4">
              <Link href={orderPath(result.code, result.token)} className="btn btn-primary w-full">
                Buka halaman pembayaran
              </Link>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
