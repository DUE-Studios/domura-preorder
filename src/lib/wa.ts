import type { Order, OrderItem, BankAccount } from "@/db/schema";
import type { StoreSettings } from "./settings-defaults";
import { rupiah, displayPhone, formatDateTime, formatDate } from "./format";

export function fillTemplate(template: string, vars: Record<string, string>) {
  const out = template.replace(/\{([a-z_]+)\}/g, (m, key: string) => (key in vars ? vars[key] : m));
  // tidy up: drop lines that became empty-only twice in a row
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function itemLines(items: Pick<OrderItem, "productName" | "variantName" | "qty" | "price">[]) {
  return items
    .map(
      (it, i) =>
        `${i + 1}. ${it.productName}${it.variantName && it.variantName !== "Standar" ? ` (${it.variantName})` : ""} x${it.qty} = ${rupiah(it.price * it.qty)}`,
    )
    .join("\n");
}

type Ctx = {
  order: Order;
  items: Pick<OrderItem, "productName" | "variantName" | "qty" | "price">[];
  settings: StoreSettings;
  bank?: Pick<BankAccount, "bankName" | "accountNumber" | "accountHolder"> | null;
  link: string;
  shipEstimate?: Date | null;
};

export function orderVars({ order, items, settings, bank, link, shipEstimate }: Ctx) {
  return {
    toko: settings.storeName,
    kode: order.code,
    batch: order.batchName,
    nama: order.customerName,
    wa: displayPhone(order.customerPhone),
    daftar_item: itemLines(items),
    subtotal: rupiah(order.subtotal),
    kurir: `${order.courier}${order.shippingEtd ? `, ${order.shippingEtd}` : ""}`,
    ongkir: rupiah(order.shippingCost),
    kode_unik: rupiah(order.uniqueCode),
    total: rupiah(order.total),
    rekening: bank ? `${bank.bankName} ${bank.accountNumber} a.n. ${bank.accountHolder}` : "-",
    penerima: order.recipientName,
    kecamatan: order.district,
    kota: order.city,
    catatan: order.note ? `Catatan: ${order.note}` : "",
    link,
    batas: formatDateTime(order.paymentDeadline),
    estimasi: shipEstimate ? formatDate(shipEstimate) : "sesuai jadwal batch",
    resi: order.trackingNumber ?? "-",
    kurir_kirim: order.shippingCourier ?? order.courier,
  };
}

/** Pesan konfirmasi dari pembeli ke admin. Daftar item diringkas bila URL terlalu panjang. */
export function buyerConfirmationLink(ctx: Ctx) {
  const vars = orderVars(ctx);
  let text = fillTemplate(ctx.settings.waTemplate, vars);
  let url = waLink(ctx.settings.waAdmin, text);
  if (url.length > 1900) {
    const qty = ctx.items.reduce((s, i) => s + i.qty, 0);
    text = fillTemplate(ctx.settings.waTemplate, {
      ...vars,
      daftar_item: `${ctx.items.length} produk, ${qty} barang (rincian lengkap di link detail pesanan)`,
    });
    url = waLink(ctx.settings.waAdmin, text);
  }
  return url;
}
