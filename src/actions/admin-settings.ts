"use server";

import { revalidatePath } from "next/cache";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { saveSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/format";
import { PROVINCES } from "@/lib/provinces";

export type SettingsState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function saveStoreSettings(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await requireAdmin("owner");
  const storeName = str(fd, "storeName");
  if (storeName.length < 2) return { error: "Nama toko minimal 2 huruf." };
  const wa = normalizePhone(str(fd, "waAdmin"));
  if (!wa) return { error: "Nomor WhatsApp admin tidak valid. Contoh: 081234567890." };
  const paymentHours = Number(str(fd, "paymentHours"));
  const uniqueMin = Number(str(fd, "uniqueMin"));
  const uniqueMax = Number(str(fd, "uniqueMax"));
  if (!Number.isInteger(paymentHours) || paymentHours < 1 || paymentHours > 168) return { error: "Batas bayar 1–168 jam." };
  if (!Number.isInteger(uniqueMin) || !Number.isInteger(uniqueMax) || uniqueMin < 1 || uniqueMax > 999 || uniqueMin > uniqueMax || uniqueMax - uniqueMin < 49) {
    return { error: "Rentang kode unik harus di antara 1–999 dengan selisih minimal 50." };
  }
  const templates = ["waTemplate", "remindTemplate", "paidTemplate", "shippedTemplate"] as const;
  const t: Record<string, string> = {};
  for (const k of templates) {
    const v = String(fd.get(k) ?? "").replace(/\r\n/g, "\n").trim();
    if (v.length < 10) return { error: "Template WhatsApp tidak boleh kosong." };
    if (v.length > 2000) return { error: "Template WhatsApp maksimal 2000 karakter." };
    t[k] = v;
  }
  await saveSettings({
    storeName,
    tagline: str(fd, "tagline").slice(0, 200),
    instagram: str(fd, "instagram").replace(/^@/, "").slice(0, 60),
    originCity: str(fd, "originCity").slice(0, 60) || "Jakarta",
    poTerms: str(fd, "poTerms").slice(0, 1000),
    waAdmin: wa,
    paymentHours,
    uniqueMin,
    uniqueMax,
    waTemplate: t.waTemplate,
    remindTemplate: t.remindTemplate,
    paidTemplate: t.paidTemplate,
    shippedTemplate: t.shippedTemplate,
  });
  revalidatePath("/", "layout");
  return { ok: "Pengaturan tersimpan." };
}

export async function saveBank(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await requireAdmin("owner");
  const id = Number(fd.get("id") || 0);
  const bankName = str(fd, "bankName");
  const accountNumber = str(fd, "accountNumber").replace(/[^\d\s-]/g, "");
  const accountHolder = str(fd, "accountHolder");
  if (bankName.length < 2) return { error: "Nama bank wajib diisi." };
  if (accountNumber.replace(/\D/g, "").length < 5) return { error: "Nomor rekening tidak valid." };
  if (accountHolder.length < 2) return { error: "Nama pemilik rekening wajib diisi." };
  const sortOrder = Number(str(fd, "sortOrder")) || 0;
  if (id) {
    await db.update(schema.bankAccounts).set({ bankName, accountNumber, accountHolder, sortOrder }).where(eq(schema.bankAccounts.id, id));
  } else {
    await db.insert(schema.bankAccounts).values({ bankName, accountNumber, accountHolder, sortOrder });
  }
  revalidatePath("/admin/pengaturan");
  return { ok: "Rekening tersimpan." };
}

export async function toggleBank(fd: FormData) {
  await requireAdmin("owner");
  const id = Number(fd.get("id"));
  const active = fd.get("active") === "1";
  await db.update(schema.bankAccounts).set({ isActive: active }).where(eq(schema.bankAccounts.id, id));
  revalidatePath("/admin/pengaturan");
}

export async function deleteBank(fd: FormData) {
  await requireAdmin("owner");
  const id = Number(fd.get("id"));
  // Pesanan yang memilih rekening ini otomatis di-set null (FK on delete set null).
  await db.delete(schema.bankAccounts).where(eq(schema.bankAccounts.id, id));
  revalidatePath("/admin/pengaturan");
}

export async function saveRates(_: SettingsState, fd: FormData): Promise<SettingsState> {
  await requireAdmin("owner");
  const rows: { province: string; ratePerKg: number; etd: string }[] = [];
  for (const p of PROVINCES) {
    const rate = Number(String(fd.get(`rate:${p}`) ?? "").replace(/\D/g, ""));
    const etd = String(fd.get(`etd:${p}`) ?? "").trim().slice(0, 30) || "-";
    if (!Number.isInteger(rate) || rate < 0 || rate > 10_000_000) return { error: `Tarif ${p} tidak valid.` };
    rows.push({ province: p, ratePerKg: rate, etd });
  }
  await db.transaction(async (tx) => {
    await tx.delete(schema.shippingRates).where(inArray(schema.shippingRates.province, [...PROVINCES]));
    await tx.insert(schema.shippingRates).values(rows);
  });
  revalidatePath("/admin/pengaturan");
  return { ok: "Tarif ongkir tersimpan." };
}
