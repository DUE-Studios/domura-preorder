"use server";

import { redirect } from "next/navigation";
import { count, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { checkPassword, endAdminSession, hashPassword, startAdminSession } from "@/lib/auth";

export async function adminLogin(_: { error?: string; email?: string } | undefined, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan password.", email };
  const [a] = await db.select().from(schema.admins).where(eq(schema.admins.email, email));
  if (!a || !a.isActive || !(await checkPassword(password, a.passwordHash))) {
    return { error: "Email atau password salah.", email };
  }
  await startAdminSession(a.id);
  redirect("/admin");
}

export async function adminLogout() {
  await endAdminSession();
  redirect("/admin/masuk");
}

/** Membuat akun Owner pertama. Hanya berjalan selama belum ada admin sama sekali. */
export async function setupOwner(_: { error?: string; values?: Record<string, string> } | undefined, fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const values = { name, email };
  if (name.length < 2) return { error: "Nama minimal 2 huruf.", values };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Email tidak valid.", values };
  if (password.length < 10) return { error: "Password minimal 10 karakter.", values };
  if (password !== confirm) return { error: "Konfirmasi password tidak sama.", values };
  const passwordHash = await hashPassword(password);
  const created = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(724002)`);
    const [{ n }] = await tx.select({ n: count() }).from(schema.admins);
    if (n > 0) return null;
    const [a] = await tx.insert(schema.admins).values({ name, email, passwordHash, role: "owner" }).returning({ id: schema.admins.id });
    return a;
  });
  if (!created) redirect("/admin/masuk");
  await startAdminSession(created.id);
  redirect("/admin/pengaturan");
}
