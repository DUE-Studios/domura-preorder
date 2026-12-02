"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { checkPassword, endAdminSession, startAdminSession } from "@/lib/auth";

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
