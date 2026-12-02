"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { checkPassword, hashPassword, requireAdmin } from "@/lib/auth";

export type StaffState = { error?: string; ok?: string } | undefined;

export async function addStaff(_: StaffState, fd: FormData): Promise<StaffState> {
  await requireAdmin("owner");
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const role = fd.get("role") === "owner" ? "owner" : "staff";
  if (name.length < 2) return { error: "Nama minimal 2 huruf." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Email tidak valid." };
  if (password.length < 8) return { error: "Password minimal 8 karakter." };
  const [exists] = await db.select({ id: schema.admins.id }).from(schema.admins).where(eq(schema.admins.email, email));
  if (exists) return { error: "Email sudah dipakai admin lain." };
  await db.insert(schema.admins).values({ name, email, role, passwordHash: await hashPassword(password) });
  revalidatePath("/admin/staf");
  return { ok: `${name} ditambahkan. Bagikan email & password-nya secara pribadi.` };
}

export async function toggleStaff(fd: FormData) {
  const me = await requireAdmin("owner");
  const id = Number(fd.get("id"));
  if (id === me.id) return;
  const active = fd.get("active") === "1";
  if (!active) {
    const [target] = await db.select().from(schema.admins).where(eq(schema.admins.id, id));
    if (target?.role === "owner") {
      const [{ n }] = await db
        .select({ n: count() })
        .from(schema.admins)
        .where(and(eq(schema.admins.role, "owner"), eq(schema.admins.isActive, true), ne(schema.admins.id, id)));
      if (n === 0) return;
    }
  }
  await db.update(schema.admins).set({ isActive: active }).where(eq(schema.admins.id, id));
  revalidatePath("/admin/staf");
}

export async function changeOwnPassword(_: StaffState, fd: FormData): Promise<StaffState> {
  const me = await requireAdmin();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next.length < 8) return { error: "Password baru minimal 8 karakter." };
  const [row] = await db.select().from(schema.admins).where(eq(schema.admins.id, me.id));
  if (!row || !(await checkPassword(current, row.passwordHash))) return { error: "Password lama salah." };
  await db.update(schema.admins).set({ passwordHash: await hashPassword(next) }).where(eq(schema.admins.id, me.id));
  return { ok: "Password diganti." };
}
