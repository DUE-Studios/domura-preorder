import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { loadOrderForBuyer } from "@/lib/order-access";
import { expireOverdueOrders } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { siteUrl, orderPath } from "@/lib/site-url";
import { buyerConfirmationLink } from "@/lib/wa";
import { formatDate, formatDateTime, rupiah, displayPhone } from "@/lib/format";
import { PAID_STATUSES } from "@/lib/status";
import type { OrderStatus } from "@/db/schema";
import { DomuSays, EmptyState, Notice, ProductImage, StatusPill, cx } from "@/components/ui";
import { CopyButton, Countdown } from "@/components/client-ui";
import { PaymentPanel } from "./payment-panel";
import { CancelOrder } from "./cancel-order";

export const metadata: Metadata = { title: "Pesanan", robots: { index: false } };

const RANK: Record<OrderStatus, number> = {
  pending_payment: 0,
  awaiting_verification: 1,
  paid: 2,
  processing: 3,
  shipped: 4,
  completed: 5,
  expired: -1,
  cancelled: -1,
};

export default async function OrderPage({ params, searchParams }: PageProps<"/pesanan/[code]">) {
  const { code } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : null;
  await expireOverdueOrders();
  const data = await loadOrderForBuyer(decodeURIComponent(code), token);

  if (!data) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-8">
        <EmptyState title="Pesanan tidak ditemukan" action={<Link href="/lacak" className="btn btn-primary">Lacak dengan kode & nomor WA</Link>}>
          Link pesanan mungkin terpotong. Gunakan halaman lacak, atau masuk ke akun yang dipakai saat memesan.
        </EmptyState>
      </div>
    );
  }

  const { order, items } = data;
  const [settings, banks, base, batchRow] = await Promise.all([
    getSettings(),
    db
      .select()
      .from(schema.bankAccounts)
      .where(eq(schema.bankAccounts.isActive, true))
      .orderBy(asc(schema.bankAccounts.sortOrder), asc(schema.bankAccounts.id)),
    siteUrl(),
    order.batchId
      ? db.select({ shipEstimate: schema.batches.shipEstimate }).from(schema.batches).where(eq(schema.batches.id, order.batchId))
      : Promise.resolve([]),
  ]);
  const shipEstimate = batchRow[0]?.shipEstimate ?? null;
  const link = base + orderPath(order.code, order.token);
  const waLinks = Object.fromEntries(
    (banks.length ? banks : [null]).map((b) => [
      b ? b.id : 0,
      buyerConfirmationLink({ order, items, settings, bank: b, link, shipEstimate }),
    ]),
  );
  const rank = RANK[order.status];
  const awaitingMoney = order.status === "pending_payment" || order.status === "awaiting_verification";
  const totalStr = order.total.toLocaleString("id-ID");
  const head = totalStr.slice(0, -3);
  const tail = totalStr.slice(-3);

  const steps: { label: string; detail?: string; done: boolean; current?: boolean }[] = [
    { label: "Pesanan dibuat", detail: formatDateTime(order.createdAt), done: true },
    {
      label: `Transfer ${rupiah(order.total)}`,
      detail: awaitingMoney ? `Batas ${formatDateTime(order.paymentDeadline)}` : undefined,
      done: rank >= 1,
      current: rank === 0,
    },
    {
      label: "Kirim bukti lewat WhatsApp",
      detail: order.waClickedAt ? `Dibuka ${formatDateTime(order.waClickedAt)}` : undefined,
      done: rank >= 1,
      current: rank === 0,
    },
    {
      label: "Pembayaran dicek admin",
      detail: order.paidAt ? `Lunas ${formatDateTime(order.paidAt)}` : rank === 1 ? "Sedang dicocokkan dengan mutasi" : undefined,
      done: rank >= 2,
      current: rank === 1,
    },
    {
      label: "Diproses setelah batch ditutup",
      detail: shipEstimate ? `Estimasi kirim ${formatDate(shipEstimate)}` : undefined,
      done: rank >= 3,
      current: rank === 2,
    },
    {
      label: "Dikirim",
      detail: order.trackingNumber ? `${order.shippingCourier ?? order.courier} · resi ${order.trackingNumber}` : undefined,
      done: rank >= 4,
      current: rank === 3,
    },
    { label: "Selesai", done: rank >= 5, current: rank === 4 },
  ];

  return (
    <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <p className="text-sm font-bold text-ink-500">Pesanan</p>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[1.9rem] font-semibold tracking-tight">{order.code}</h1>
        <StatusPill status={order.status} />
      </div>
      <p className="font-semibold text-ink-500">
        {order.batchName} · dibuat {formatDateTime(order.createdAt)}
      </p>

      {order.status === "expired" ? (
        <Notice tone="warn" className="mt-4">
          Pesanan kedaluwarsa karena belum dibayar sampai {formatDateTime(order.paymentDeadline)}. Kuotanya sudah
          dilepas. Kalau kamu sudah terlanjur transfer, segera hubungi admin lewat WhatsApp.
        </Notice>
      ) : null}
      {order.status === "cancelled" ? (
        <Notice tone="bad" className="mt-4">
          Pesanan dibatalkan{order.cancelReason ? `: ${order.cancelReason}` : ""}.
        </Notice>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-6">
          {awaitingMoney ? (
            <div>
            <DomuSays pose={order.status === "pending_payment" ? "camera" : "cheering"} className="relative z-0 -mb-10">
              {order.status === "pending_payment" ? "Habis transfer, screenshot buktinya ya!" : "Makasih! Admin lagi cek transfermu."}
            </DomuSays>
            <section className="relative z-10 overflow-hidden rounded-[1.875rem] bg-cream-50 shadow-soft">
              <div className="bg-orange-500 px-5 pb-6 pt-5 text-white sm:px-7">
                <p className="text-sm text-white/85">Total bayar</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <p className="font-display text-[2.5rem] font-semibold leading-none tabular-nums sm:text-5xl">
                    Rp{head}
                    <span className="rounded-lg bg-white px-1.5 text-rust-600">{tail}</span>
                  </p>
                  <CopyButton value={String(order.total)} label="Salin nominal" />
                </div>
                <p className="mt-3 text-sm text-white/85">
                  Transfer tepat sampai 3 digit terakhir supaya pesananmu langsung ketemu.
                </p>
                {order.status === "pending_payment" ? (
                  <div className="mt-4">
                    <p className="mb-2 text-sm text-white/85">Sisa waktu bayar</p>
                    <Countdown to={order.paymentDeadline.toISOString()} expiredText="Waktu bayar habis — muat ulang halaman" />
                  </div>
                ) : (
                  <Notice tone="info" className="mt-4">
                    Bukti sudah dikirim? Admin sedang mencocokkan transfermu. Status berubah jadi Lunas setelah dicek.
                  </Notice>
                )}
              </div>
              <PaymentPanel
                code={order.code}
                token={order.token}
                status={order.status}
                banks={banks.map((b) => ({ id: b.id, bankName: b.bankName, accountNumber: b.accountNumber, accountHolder: b.accountHolder }))}
                initialBankId={order.bankAccountId}
                waLinks={waLinks}
              />
            </section>
            </div>
          ) : null}

          <section className="card p-5 sm:p-7">
            <h2 className="text-xl font-semibold">Progres pesanan</h2>
            <ol className="mt-4 space-y-3.5">
              {steps.map((s) => (
                <li key={s.label} className="flex gap-3">
                  <span className="tick mt-0.5" data-done={s.done && rank >= 0} data-current={!s.done && s.current && rank >= 0}>
                    {s.done && rank >= 0 ? (
                      <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden>
                        <path d="M2.5 7.5 5.5 10.5 11.5 3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : null}
                  </span>
                  <div>
                    <p
                      className={cx(
                        "font-semibold leading-tight",
                        s.done && rank >= 0 && "text-ink-500 line-through decoration-2",
                        rank < 0 && "text-ink-300",
                      )}
                    >
                      {s.label}
                    </p>
                    {s.detail ? <p className="text-sm font-semibold text-ink-500">{s.detail}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
            {order.trackingNumber ? (
              <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-khaki-200 p-4">
                <div className="mr-auto">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ink-700">No. resi {order.shippingCourier}</p>
                  <p className="font-display text-xl font-semibold">{order.trackingNumber}</p>
                </div>
                <CopyButton value={order.trackingNumber} label="Salin resi" />
              </div>
            ) : null}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card overflow-hidden">
            <div className="border-b-2 border-line bg-cream-200 px-5 py-3 font-display text-lg font-semibold">Rincian</div>
            <ul className="space-y-3 px-5 py-4">
              {items.map((it) => (
                <li key={it.id} className="flex gap-3">
                  <ProductImage src={it.image} alt="" sizes="56px" className="h-14 w-14 flex-none rounded-xl border border-line bg-peach-200" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-extrabold">{it.productName}</p>
                    <p className="font-semibold text-ink-500">
                      {it.variantName !== "Standar" ? `${it.variantName} · ` : ""}
                      {it.qty} × {rupiah(it.price)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t-2 border-dashed border-line px-5 py-4 text-sm font-semibold">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupiah(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Ongkir {order.courier}{order.shippingEtd ? ` (${order.shippingEtd})` : ""}</dt><dd>{rupiah(order.shippingCost)}</dd></div>
              <div className="flex justify-between"><dt>Kode unik</dt><dd>{rupiah(order.uniqueCode)}</dd></div>
              <div className="flex justify-between border-t-2 border-line pt-2 font-display text-lg"><dt>Total</dt><dd>{rupiah(order.total)}</dd></div>
              {PAID_STATUSES.includes(order.status) ? <p className="pt-1 text-xs font-bold text-leaf-600">Sudah dibayar</p> : null}
            </dl>
          </section>

          <section className="card px-5 py-4 text-sm">
            <h2 className="font-display text-lg font-semibold">Dikirim ke</h2>
            <p className="mt-1 font-extrabold">{order.recipientName} · {displayPhone(order.recipientPhone)}</p>
            <p className="font-semibold text-ink-700">
              {order.addressDetail}, {order.district}, {order.city}, {order.province} {order.postalCode}
            </p>
            {order.note ? <p className="mt-2 font-semibold text-ink-500">Catatan: {order.note}</p> : null}
          </section>

          {!order.customerId ? (
            <section className="rounded-[1.75rem] border-2 border-dashed border-orange-500 bg-cream-50 px-5 py-4 text-sm">
              <p className="font-display text-base font-semibold">Simpan link pesanan ini</p>
              <p className="mt-1 font-semibold text-ink-500">
                Kamu belanja tanpa akun. Link ini juga ikut terkirim di pesan WhatsApp-mu, atau lacak dengan kode{" "}
                <strong className="text-ink-900">{order.code}</strong> + nomor WA.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton value={link} label="Salin link pesanan" />
                <Link href={`/akun/daftar?pesanan=${encodeURIComponent(order.code)}&t=${encodeURIComponent(order.token)}`} className="btn btn-ghost btn-sm">
                  Simpan ke akun baru
                </Link>
              </div>
            </section>
          ) : null}

          {order.status === "pending_payment" ? <CancelOrder code={order.code} token={order.token} /> : null}
        </aside>
      </div>
    </div>
  );
}
