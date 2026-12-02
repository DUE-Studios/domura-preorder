import "server-only";
import { and, eq, ilike, or, type SQL } from "drizzle-orm";
import { schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { STATUS_LABEL } from "./status";

export function orderFilters(sp: Record<string, string | string[] | undefined>) {
  const status = typeof sp.status === "string" && sp.status in STATUS_LABEL ? (sp.status as OrderStatus) : null;
  const batch = typeof sp.batch === "string" && /^\d+$/.test(sp.batch) ? Number(sp.batch) : null;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const conds: SQL[] = [];
  if (status) conds.push(eq(schema.orders.status, status));
  if (batch) conds.push(eq(schema.orders.batchId, batch));
  if (q) {
    const digits = q.replace(/[^\d]/g, "");
    const like = `%${q.replace(/[%_]/g, "")}%`;
    const parts: SQL[] = [ilike(schema.orders.code, like), ilike(schema.orders.customerName, like)];
    if (digits.length >= 4) {
      parts.push(ilike(schema.orders.customerPhone, `%${digits.replace(/^0/, "")}%`));
      const n = Number(digits);
      if (Number.isSafeInteger(n)) parts.push(eq(schema.orders.total, n));
    }
    conds.push(or(...parts)!);
  }
  return { status, batch, q, where: conds.length ? and(...conds) : undefined };
}
