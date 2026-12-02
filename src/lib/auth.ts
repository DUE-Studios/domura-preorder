import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

const CUSTOMER_COOKIE = "dm_session";
const ADMIN_COOKIE = "dm_admin";

let cachedSecret: Uint8Array | null = null;

/**
 * Kunci penandatangan sesi: AUTH_SECRET dari env bila ada, selain itu kunci acak
 * yang dibuat sekali saat migrasi dan disimpan di database (settings.authSecret).
 */
async function secretKey() {
  if (cachedSecret) return cachedSecret;
  const env = process.env.AUTH_SECRET;
  if (env && env.length >= 32) {
    cachedSecret = new TextEncoder().encode(env);
    return cachedSecret;
  }
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "authSecret"));
  const stored = row && typeof row.value === "string" ? row.value : null;
  if (stored && stored.length >= 32) {
    cachedSecret = new TextEncoder().encode(stored);
    return cachedSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Kunci sesi belum ada. Jalankan migrasi database (npm run db:migrate).");
  }
  return new TextEncoder().encode("dev-only-secret-dev-only-secret-dev-only");
}

type SessionPayload = { sub: string; kind: "customer" | "admin" };

async function sign(payload: SessionPayload, days: number) {
  return new SignJWT({ kind: payload.kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(await secretKey());
}

async function verify(token: string | undefined, kind: SessionPayload["kind"]) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await secretKey(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || !payload.sub) return null;
    const id = Number(payload.sub);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function checkPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

/* ---------- customers ---------- */

export async function startCustomerSession(customerId: number) {
  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, await sign({ sub: String(customerId), kind: "customer" }, 30), {
    ...cookieBase,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endCustomerSession() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

export const getCustomer = cache(async () => {
  const jar = await cookies();
  const id = await verify(jar.get(CUSTOMER_COOKIE)?.value, "customer");
  if (!id) return null;
  const [row] = await db
    .select({
      id: schema.customers.id,
      name: schema.customers.name,
      email: schema.customers.email,
      phone: schema.customers.phone,
    })
    .from(schema.customers)
    .where(eq(schema.customers.id, id));
  return row ?? null;
});

export async function requireCustomer(next = "/akun") {
  const c = await getCustomer();
  if (!c) redirect(`/akun/masuk?next=${encodeURIComponent(next)}`);
  return c;
}

/* ---------- admins ---------- */

export async function startAdminSession(adminId: number) {
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, await sign({ sub: String(adminId), kind: "admin" }, 7), {
    ...cookieBase,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export const getAdmin = cache(async () => {
  const jar = await cookies();
  const id = await verify(jar.get(ADMIN_COOKIE)?.value, "admin");
  if (!id) return null;
  const [row] = await db
    .select({
      id: schema.admins.id,
      name: schema.admins.name,
      email: schema.admins.email,
      role: schema.admins.role,
      isActive: schema.admins.isActive,
    })
    .from(schema.admins)
    .where(eq(schema.admins.id, id));
  if (!row || !row.isActive) return null;
  return row;
});

export async function requireAdmin(role?: "owner") {
  const a = await getAdmin();
  if (!a) redirect("/admin/masuk");
  if (role === "owner" && a.role !== "owner") redirect("/admin?err=owner");
  return a;
}
