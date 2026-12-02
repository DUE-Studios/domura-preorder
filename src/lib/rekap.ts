import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { OPEN_STATUSES, PAID_STATUSES } from "./status";

/** Jumlah barang per varian dalam satu batch: lunas (siap dipesan ke supplier) dan masih menunggu bayar. */
export async function batchRekap(batchId: number) {
  const rows = await db
    .select({
      productName: schema.orderItems.productName,
      variantName: schema.orderItems.variantName,
      variantId: schema.orderItems.variantId,
      paidQty: sql<number>`coalesce(sum(case when ${inArray(schema.orders.status, PAID_STATUSES)} then ${schema.orderItems.qty} else 0 end),0)::int`,
      openQty: sql<number>`coalesce(sum(case when ${inArray(schema.orders.status, OPEN_STATUSES)} then ${schema.orderItems.qty} else 0 end),0)::int`,
      paidAmount: sql<number>`coalesce(sum(case when ${inArray(schema.orders.status, PAID_STATUSES)} then ${schema.orderItems.qty} * ${schema.orderItems.price} else 0 end),0)::int`,
    })
    .from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .where(and(eq(schema.orders.batchId, batchId)))
    .groupBy(schema.orderItems.productName, schema.orderItems.variantName, schema.orderItems.variantId)
    .orderBy(asc(schema.orderItems.productName), asc(schema.orderItems.variantName));
  return rows.filter((r) => r.paidQty > 0 || r.openQty > 0);
}
