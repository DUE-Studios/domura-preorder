import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { canTransition, getOrderWithItems } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { siteUrl, orderPath } from "@/lib/site-url";
import { fillTemplate, orderVars, waLink } from "@/lib/wa";
import { STATUS_LABEL } from "@/lib/status";
import { displayPhone, formatDateTime, rupiah, weightLabel } from "@/lib/format";
import { ProductImage, StatusPill } from "@/components/ui";
import { CopyButton } from "@/components/client-ui";
import { OrderActions } from "./order-actions";

export const metadata: Metadata = { title: "Detail pesanan" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/pesanan/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const data = Number.isInteger(Number(id)) ? await getOrderWithItems({ id: Number(id) }) : null;
  if (!data) notFound();
  const { order, items } = data;
  const [settings, logs, banks, base, batchRow] = await Promise.all([
    getSettings(),
    db.select().from(schema.orderLogs).where(eq(schema.orderLogs.orderId, order.id)).orderBy(desc(schema.orderLogs.createdAt)),
    db.select().from(schema.bankAccounts).orderBy(asc(schema.bankAccounts.sortOrder)),
    siteUrl(),
    order.batchId ? db.select().from(schema.batches).where(eq(schema.batches.id, order.batchId)) : Promise.resolve([]),
  ]);
  const chosenBank = banks.find((b) => b.id === order.bankAccountId) ?? null;
  const link = base + orderPath(order.code, order.token);
  const vars = orderVars({ order, items, settings, bank: chosenBank, link, shipEstimate: batchRow[0]?.shipEstimate ?? null });
  const templates = [
    { key: "remind", label: "Ingatkan bayar", show: order.status === "pending_payment", text: settings.remindTemplate },
    { key: "paid", label: "Konfirmasi lunas", show: ["paid", "processing"].includes(order.status), text: settings.paidTemplate },
    { key: "shipped", label: "Info resi", show: ["shipped", "completed"].includes(order.status), text: settings.shippedTemplate },
  ].filter((t) => t.show);
  const fullAddress = `${order.recipientName} (${displayPhone(order.recipientPhone)})\n${order.addressDetail}, ${order.district}, ${order.city}, ${order.province} ${order.postalCode}`;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/admin/pesanan" className="btn btn-ghost -ml-3 mb-2">
        <ArrowLeft size={18} strokeWidth={2.6} /> Pesanan
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-semibold">{order.code}</h1>
        <StatusPill status={order.status} />
      </div>
      <p className="mt-1 font-semibold text-ink-500">
        {order.batchName} · dibuat {formatDateTime(order.createdAt)}
        {order.customerId ? " · pembeli terdaftar" : " · tamu"}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink-500">Total yang harus ditransfer</p>
                <p className="font-display text-3xl font-semibold tabular-nums">{rupiah(order.total)}</p>
              </div>
              <div className="text-right text-sm font-semibold text-ink-500">
                <p>Rekening dipilih pembeli: <span className="font-extrabold text-ink-900">{chosenBank ? `${chosenBank.bankName} ${chosenBank.accountNumber}` : "-"}</span></p>
                <p>WA dibuka: {order.waClickedAt ? formatDateTime(order.waClickedAt) : "belum"}</p>
                {order.status === "pending_payment" ? <p>Batas bayar: {formatDateTime(order.paymentDeadline)}</p> : null}
                {order.paidAt ? <p>Lunas: {formatDateTime(order.paidAt)}{order.paidToBank ? ` ke ${order.paidToBank}` : ""}</p> : null}
              </div>
            </div>
            <OrderActions
              id={order.id}
              status={order.status}
              allowed={{
                paid: canTransition(order.status, "paid"),
                invalid: canTransition(order.status, "pending_payment"),
                processing: canTransition(order.status, "processing"),
                shipped: canTransition(order.status, "shipped"),
                completed: canTransition(order.status, "completed"),
                cancelled: canTransition(order.status, "cancelled"),
              }}
              banks={banks.map((b) => `${b.bankName} ${b.accountNumber}`)}
              defaultBank={chosenBank ? `${chosenBank.bankName} ${chosenBank.accountNumber}` : ""}
              defaultCourier={order.shippingCourier ?? ""}
            />
          </section>

          <section className="card overflow-hidden">
            <div className="border-b-2 border-line bg-cream-200 px-5 py-3 font-display text-lg font-semibold">Barang ({weightLabel(order.weightGrams)})</div>
            <ul className="divide-y-2 divide-line/60">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 px-5 py-3">
                  <ProductImage src={it.image} alt="" sizes="48px" className="h-12 w-12 flex-none rounded-xl border-2 border-ink-900 bg-peach-200" />
                  <div className="mr-auto text-sm">
                    <p className="font-extrabold">{it.productName}</p>
                    <p className="font-semibold text-ink-500">{it.variantName}</p>
                  </div>
                  <p className="text-sm font-semibold">{it.qty} × {rupiah(it.price)}</p>
                  <p className="w-28 text-right font-bold">{rupiah(it.qty * it.price)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t-2 border-dashed border-line px-5 py-4 text-sm font-semibold">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupiah(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Ongkir {order.courier} ({order.shippingEtd})</dt><dd>{rupiah(order.shippingCost)}</dd></div>
              <div className="flex justify-between"><dt>Kode unik</dt><dd>{rupiah(order.uniqueCode)}</dd></div>
              <div className="flex justify-between font-display text-lg"><dt>Total</dt><dd>{rupiah(order.total)}</dd></div>
            </dl>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Riwayat status</h2>
            <ol className="mt-3 space-y-3">
              {logs.map((l) => (
                <li key={l.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full bg-orange-500" />
                  <div>
                    <p className="font-bold">
                      {l.fromStatus ? `${STATUS_LABEL[l.fromStatus]} → ` : ""}
                      {STATUS_LABEL[l.toStatus]}
                    </p>
                    <p className="font-semibold text-ink-500">
                      {formatDateTime(l.createdAt)} · {l.actor}
                      {l.note ? ` · ${l.note}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="font-display text-lg font-semibold">Pembeli</h2>
            <p className="mt-1 font-extrabold">{order.customerName}</p>
            <p className="font-semibold text-ink-500">{displayPhone(order.customerPhone)}{order.customerEmail ? ` · ${order.customerEmail}` : ""}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="btn btn-wa btn-sm" href={`https://wa.me/${order.customerPhone}`} target="_blank" rel="noreferrer">
                <MessageCircle size={16} /> Chat
              </a>
              {templates.map((t) => (
                <a key={t.key} className="btn btn-cream btn-sm" href={waLink(order.customerPhone, fillTemplate(t.text, vars))} target="_blank" rel="noreferrer">
                  {t.label}
                </a>
              ))}
            </div>
          </section>

          <section className="card p-5 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Alamat kirim</h2>
              <CopyButton value={fullAddress} label="Salin" />
            </div>
            <p className="mt-2 whitespace-pre-line font-semibold">{fullAddress}</p>
            {order.note ? <p className="mt-3 rounded-xl bg-khaki-200 px-3 py-2 font-bold">Catatan: {order.note}</p> : null}
            {order.trackingNumber ? (
              <p className="mt-3 font-bold">Resi: {order.shippingCourier} {order.trackingNumber}</p>
            ) : null}
            {order.cancelReason ? <p className="mt-3 font-bold text-berry-600">Alasan batal: {order.cancelReason}</p> : null}
          </section>

          <section className="card p-5 text-sm">
            <h2 className="font-display text-lg font-semibold">Link pesanan pembeli</h2>
            <p className="mt-1 break-all font-semibold text-ink-500">{link}</p>
            <CopyButton value={link} label="Salin link" className="mt-3" />
          </section>
        </aside>
      </div>
    </div>
  );
}
