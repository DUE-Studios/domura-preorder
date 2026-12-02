"use server";

import { z } from "zod";
import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";
import { getCustomer } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { createOrder, OrderError } from "@/lib/orders";
import { PROVINCES } from "@/lib/provinces";
import { storeReadiness } from "@/lib/readiness";
import { orderPath } from "@/lib/site-url";

const schemaInput = z.object({
  items: z.array(z.object({ variantId: z.number().int(), qty: z.number().int().min(1).max(99) })).min(1).max(50),
  customerName: z.string().trim().min(2, "Nama minimal 2 huruf").max(80),
  customerPhone: z.string().trim().min(8, "Nomor WA belum diisi"),
  customerEmail: z.union([z.literal(""), z.email("Format email tidak valid")]).optional(),
  recipientName: z.string().trim().min(2, "Nama penerima minimal 2 huruf").max(80),
  recipientPhone: z.string().trim().min(8, "Nomor HP penerima belum diisi"),
  province: z.string().refine((v) => (PROVINCES as readonly string[]).includes(v), "Pilih provinsi"),
  city: z.string().trim().min(2, "Kota/kabupaten belum diisi").max(80),
  district: z.string().trim().min(2, "Kecamatan belum diisi").max(80),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Kode pos 5 angka"),
  addressDetail: z.string().trim().min(10, "Tulis alamat lengkap (jalan, nomor, RT/RW)").max(300),
  note: z.string().trim().max(200, "Catatan maksimal 200 karakter").optional(),
  saveAddress: z.boolean().optional(),
  agree: z.literal(true, { error: "Centang persetujuan syarat PO" }),
});

export type CheckoutInput = z.input<typeof schemaInput>;
export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; error: string; fields?: Partial<Record<string, string>> };

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const parsed = schemaInput.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "form");
      if (!fields[k]) fields[k] = issue.message;
    }
    return { ok: false, error: "Ada data yang perlu diperbaiki.", fields };
  }
  const d = parsed.data;
  const phone = normalizePhone(d.customerPhone);
  const recipientPhone = normalizePhone(d.recipientPhone);
  if (!phone) return { ok: false, error: "Nomor WA tidak valid.", fields: { customerPhone: "Gunakan nomor Indonesia, contoh 0812xxxxxxx" } };
  if (!recipientPhone)
    return { ok: false, error: "Nomor HP penerima tidak valid.", fields: { recipientPhone: "Gunakan nomor Indonesia, contoh 0812xxxxxxx" } };

  const readiness = await storeReadiness();
  if (!readiness.ready) {
    return { ok: false, error: "Toko belum siap menerima pembayaran. Silakan hubungi admin." };
  }

  const customer = await getCustomer();
  try {
    const order = await createOrder({
      items: d.items,
      customerId: customer?.id ?? null,
      customerName: d.customerName,
      customerPhone: phone,
      customerEmail: d.customerEmail ? d.customerEmail.toLowerCase() : null,
      recipientName: d.recipientName,
      recipientPhone,
      province: d.province,
      city: d.city,
      district: d.district,
      postalCode: d.postalCode,
      addressDetail: d.addressDetail,
      note: d.note || null,
    });

    if (customer && d.saveAddress) {
      const existing = await db
        .select({ id: schema.addresses.id })
        .from(schema.addresses)
        .where(
          and(
            eq(schema.addresses.customerId, customer.id),
            eq(schema.addresses.detail, d.addressDetail),
            eq(schema.addresses.postalCode, d.postalCode),
          ),
        );
      if (existing.length === 0) {
        const hasAny = await db
          .select({ id: schema.addresses.id })
          .from(schema.addresses)
          .where(eq(schema.addresses.customerId, customer.id))
          .limit(1);
        await db.insert(schema.addresses).values({
          customerId: customer.id,
          label: "Alamat",
          recipientName: d.recipientName,
          recipientPhone,
          province: d.province,
          city: d.city,
          district: d.district,
          postalCode: d.postalCode,
          detail: d.addressDetail,
          isDefault: hasAny.length === 0,
        });
      }
    }
    return { ok: true, url: orderPath(order.code, order.token) };
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, error: err.message };
    console.error("placeOrder failed", err);
    return { ok: false, error: "Pesanan gagal dibuat. Coba lagi sebentar." };
  }
}
