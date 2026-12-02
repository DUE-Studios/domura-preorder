import { NextResponse, type NextRequest } from "next/server";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAdmin } from "@/lib/auth";
import { orderFilters } from "@/lib/admin-queries";
import { batchRekap } from "@/lib/rekap";
import { STATUS_LABEL } from "@/lib/status";
import { displayPhone, formatDateTime } from "@/lib/format";

function csv(rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    // Cegah formula injection saat dibuka di Excel/Sheets.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

function file(name: string, body: string) {
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(req: NextRequest) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const stamp = new Date().toISOString().slice(0, 10);

  if (sp.type === "rekap") {
    const batchId = Number(sp.batch);
    if (!Number.isInteger(batchId)) return NextResponse.json({ error: "batch wajib" }, { status: 400 });
    const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, batchId));
    if (!batch) return NextResponse.json({ error: "batch tidak ditemukan" }, { status: 404 });
    const rows = await batchRekap(batchId);
    return file(
      `rekap-${batchId}-${stamp}.csv`,
      csv([["Produk", "Varian", "Qty lunas", "Qty menunggu bayar", "Nilai lunas"], ...rows.map((r) => [r.productName, r.variantName, r.paidQty, r.openQty, r.paidAmount])]),
    );
  }

  const { where } = orderFilters(sp);
  const orders = await db.select().from(schema.orders).where(where).orderBy(desc(schema.orders.createdAt)).limit(5000);
  const items = orders.length
    ? await db
        .select()
        .from(schema.orderItems)
        .where(inArray(schema.orderItems.orderId, orders.map((o) => o.id)))
        .orderBy(asc(schema.orderItems.id))
    : [];
  const header = [
    "Kode", "Status", "Batch", "Dibuat", "Nama pemesan", "WA pemesan", "Email", "Penerima", "HP penerima",
    "Alamat", "Kecamatan", "Kota", "Provinsi", "Kode pos", "Barang", "Berat (g)", "Subtotal", "Ongkir",
    "Kode unik", "Total", "Lunas pada", "Rekening masuk", "Kurir", "Resi", "Catatan",
  ];
  const body = orders.map((o) => [
    o.code,
    STATUS_LABEL[o.status],
    o.batchName,
    formatDateTime(o.createdAt),
    o.customerName,
    displayPhone(o.customerPhone),
    o.customerEmail,
    o.recipientName,
    displayPhone(o.recipientPhone),
    o.addressDetail,
    o.district,
    o.city,
    o.province,
    o.postalCode,
    items
      .filter((i) => i.orderId === o.id)
      .map((i) => `${i.productName}${i.variantName !== "Standar" ? ` (${i.variantName})` : ""} x${i.qty}`)
      .join("; "),
    o.weightGrams,
    o.subtotal,
    o.shippingCost,
    o.uniqueCode,
    o.total,
    o.paidAt ? formatDateTime(o.paidAt) : "",
    o.paidToBank,
    o.shippingCourier ?? o.courier,
    o.trackingNumber,
    o.note,
  ]);
  return file(`pesanan-${stamp}.csv`, csv([header, ...body]));
}
