"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import {
  checkPassword,
  endCustomerSession,
  getCustomer,
  hashPassword,
  requireCustomer,
  startCustomerSession,
} from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { PROVINCES } from "@/lib/provinces";

export type FormState =
  | { error?: string; ok?: string; fields?: Record<string, string>; values?: Record<string, string> }
  | undefined;

function keep(fd: FormData, omit: string[] = ["password"]) {
  const v: Record<string, string> = {};
  for (const [k, val] of fd.entries()) if (typeof val === "string" && !omit.includes(k) && !k.startsWith("$")) v[k] = val;
  return v;
}

function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/akun";
}

function firstIssues(err: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "form");
    if (!fields[k]) fields[k] = i.message;
  }
  return fields;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 huruf").max(80),
  email: z.email("Format email tidak valid").transform((s) => s.toLowerCase()),
  phone: z.string().trim().min(8, "Nomor WA belum diisi"),
  password: z.string().min(8, "Password minimal 8 karakter").max(100),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Periksa lagi isian di bawah.", fields: firstIssues(parsed.error), values: keep(fd) };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { error: "Nomor WA tidak valid.", fields: { phone: "Gunakan nomor Indonesia, contoh 0812xxxxxxx" }, values: keep(fd) };
  const [exists] = await db.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.email, parsed.data.email));
  if (exists) return { error: "Email ini sudah terdaftar. Silakan masuk.", fields: { email: "Sudah terdaftar" }, values: keep(fd) };
  const [c] = await db
    .insert(schema.customers)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      phone,
      passwordHash: await hashPassword(parsed.data.password),
    })
    .returning({ id: schema.customers.id });

  // Pesanan tamu dengan link yang baru saja dibuka bisa langsung ditautkan.
  const code = fd.get("linkCode");
  const token = fd.get("linkToken");
  if (typeof code === "string" && typeof token === "string" && code && token) {
    await db
      .update(schema.orders)
      .set({ customerId: c.id })
      .where(and(eq(schema.orders.code, code), eq(schema.orders.token, token), isNull(schema.orders.customerId)));
  }
  await startCustomerSession(c.id);
  redirect(safeNext(fd.get("next")));
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan password.", values: keep(fd) };
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.email, email));
  if (!c || !(await checkPassword(password, c.passwordHash))) {
    return { error: "Email atau password salah.", values: keep(fd) };
  }
  await startCustomerSession(c.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await endCustomerSession();
  redirect("/");
}

export async function linkGuestOrder(_: FormState, fd: FormData): Promise<FormState> {
  const customer = await requireCustomer();
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!code || !phone) return { error: "Isi kode pesanan dan nomor WA yang dipakai saat memesan.", values: keep(fd) };
  const linked = await db
    .update(schema.orders)
    .set({ customerId: customer.id })
    .where(and(eq(schema.orders.code, code), eq(schema.orders.customerPhone, phone), isNull(schema.orders.customerId)))
    .returning({ id: schema.orders.id });
  if (linked.length === 0) return { error: "Pesanan tidak ditemukan atau sudah tertaut ke akun lain.", values: keep(fd) };
  revalidatePath("/akun");
  return { ok: `Pesanan ${code} sudah masuk ke riwayatmu.` };
}

const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default("Rumah"),
  recipientName: z.string().trim().min(2, "Nama penerima minimal 2 huruf").max(80),
  recipientPhone: z.string().trim().min(8, "Nomor HP belum diisi"),
  province: z.string().refine((v) => (PROVINCES as readonly string[]).includes(v), "Pilih provinsi"),
  city: z.string().trim().min(2, "Kota/kabupaten belum diisi").max(80),
  district: z.string().trim().min(2, "Kecamatan belum diisi").max(80),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Kode pos 5 angka"),
  detail: z.string().trim().min(10, "Tulis alamat lengkap").max(300),
});

export async function addAddress(_: FormState, fd: FormData): Promise<FormState> {
  const customer = await requireCustomer("/akun/alamat");
  const parsed = addressSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Periksa lagi isian alamat.", fields: firstIssues(parsed.error), values: keep(fd) };
  const phone = normalizePhone(parsed.data.recipientPhone);
  if (!phone) return { error: "Nomor HP tidak valid.", fields: { recipientPhone: "Gunakan nomor Indonesia" }, values: keep(fd) };
  const existing = await db.select({ id: schema.addresses.id }).from(schema.addresses).where(eq(schema.addresses.customerId, customer.id));
  await db.insert(schema.addresses).values({
    ...parsed.data,
    recipientPhone: phone,
    customerId: customer.id,
    isDefault: existing.length === 0,
  });
  revalidatePath("/akun/alamat");
  return { ok: "Alamat tersimpan." };
}

export async function deleteAddress(fd: FormData) {
  const customer = await getCustomer();
  if (!customer) return;
  const id = Number(fd.get("id"));
  await db.delete(schema.addresses).where(and(eq(schema.addresses.id, id), eq(schema.addresses.customerId, customer.id)));
  revalidatePath("/akun/alamat");
}

export async function setDefaultAddress(fd: FormData) {
  const customer = await getCustomer();
  if (!customer) return;
  const id = Number(fd.get("id"));
  await db.transaction(async (tx) => {
    await tx.update(schema.addresses).set({ isDefault: false }).where(eq(schema.addresses.customerId, customer.id));
    await tx
      .update(schema.addresses)
      .set({ isDefault: true })
      .where(and(eq(schema.addresses.id, id), eq(schema.addresses.customerId, customer.id)));
  });
  revalidatePath("/akun/alamat");
}
