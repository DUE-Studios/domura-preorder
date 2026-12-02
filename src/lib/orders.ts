import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, eq, inArray, lt, sql, between } from "drizzle-orm";
import { db, schema, type Tx } from "@/db";
import type { Order, OrderStatus } from "@/db/schema";
import { getSettings } from "./settings";
import { quoteShipping } from "./shipping";
import { batchPhase } from "./batches";
import { ACTIVE_STATUSES, OPEN_STATUSES, STATUS_LABEL } from "./status";

export class OrderError extends Error {}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function makeCode(now: Date) {
  const wib = new Date(now.getTime() + 7 * 3600_000);
  const yymm = `${String(wib.getUTCFullYear()).slice(2)}${String(wib.getUTCMonth() + 1).padStart(2, "0")}`;
  let rand = "";
  for (let i = 0; i < 5; i++) rand += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `PO-${yymm}-${rand}`;
}

function makeToken() {
  return randomBytes(18).toString("base64url");
}

/* ------------------------------------------------------------------ */
/* Expiry                                                              */
/* ------------------------------------------------------------------ */

async function releaseQuota(tx: Tx, orderId: number) {
  const items = await tx
    .select({ variantId: schema.orderItems.variantId, qty: schema.orderItems.qty })
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, orderId));
  for (const it of items) {
    if (!it.variantId) continue;
    await tx
      .update(schema.variants)
      .set({ reserved: sql`greatest(${schema.variants.reserved} - ${it.qty}, 0)` })
      .where(eq(schema.variants.id, it.variantId));
  }
}

async function reserveQuota(tx: Tx, orderId: number) {
  const items = await tx
    .select({
      variantId: schema.orderItems.variantId,
      qty: schema.orderItems.qty,
      name: schema.orderItems.productName,
      variantName: schema.orderItems.variantName,
    })
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, orderId));
  for (const it of items) {
    if (!it.variantId) continue;
    const ok = await tx
      .update(schema.variants)
      .set({ reserved: sql`${schema.variants.reserved} + ${it.qty}` })
      .where(
        and(
          eq(schema.variants.id, it.variantId),
          sql`(${schema.variants.quota} is null or ${schema.variants.reserved} + ${it.qty} <= ${schema.variants.quota})`,
        ),
      )
      .returning({ id: schema.variants.id });
    if (ok.length === 0) {
      throw new OrderError(`Kuota ${it.name} (${it.variantName}) sudah habis.`);
    }
  }
}

/** Marks unpaid orders past their deadline as expired and returns quota. Safe to call often. */
export async function expireOverdueOrders() {
  const overdue = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(
      and(
        eq(schema.orders.status, "pending_payment"),
        lt(schema.orders.paymentDeadline, new Date()),
      ),
    )
    .limit(200);
  for (const { id } of overdue) {
    await db.transaction(async (tx) => {
      const changed = await tx
        .update(schema.orders)
        .set({ status: "expired", updatedAt: new Date() })
        .where(and(eq(schema.orders.id, id), eq(schema.orders.status, "pending_payment")))
        .returning({ id: schema.orders.id });
      if (changed.length === 0) return;
      await releaseQuota(tx, id);
      await tx.insert(schema.orderLogs).values({
        orderId: id,
        fromStatus: "pending_payment",
        toStatus: "expired",
        actor: "Sistem",
        note: "Lewat batas waktu pembayaran",
      });
    });
  }
  return overdue.length;
}

/* ------------------------------------------------------------------ */
/* Create                                                              */
/* ------------------------------------------------------------------ */

export type CreateOrderInput = {
  items: { variantId: number; qty: number }[];
  customerId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  recipientName: string;
  recipientPhone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  addressDetail: string;
  note: string | null;
};

export async function createOrder(input: CreateOrderInput) {
  if (input.items.length === 0) throw new OrderError("Keranjang masih kosong.");
  const merged = new Map<number, number>();
  for (const it of input.items) {
    if (!Number.isInteger(it.variantId) || !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 99) {
      throw new OrderError("Jumlah barang tidak valid.");
    }
    merged.set(it.variantId, (merged.get(it.variantId) ?? 0) + it.qty);
  }

  await expireOverdueOrders();
  const settings = await getSettings();
  const now = new Date();

  const rows = await db
    .select({ variant: schema.variants, product: schema.products, batch: schema.batches })
    .from(schema.variants)
    .innerJoin(schema.products, eq(schema.products.id, schema.variants.productId))
    .leftJoin(schema.batches, eq(schema.batches.id, schema.products.batchId))
    .where(inArray(schema.variants.id, [...merged.keys()]));

  if (rows.length !== merged.size) throw new OrderError("Ada produk di keranjang yang sudah tidak tersedia.");

  const batchIds = new Set(rows.map((r) => r.product.batchId));
  if (batchIds.size !== 1) throw new OrderError("Satu pesanan hanya boleh berisi produk dari satu batch.");
  const batch = rows[0].batch;
  if (!batch) throw new OrderError("Produk ini belum masuk batch PO.");
  const phase = batchPhase(batch, now);
  if (phase !== "open") {
    throw new OrderError(
      phase === "upcoming" ? `PO ${batch.name} belum dibuka.` : `PO ${batch.name} sudah ditutup.`,
    );
  }
  for (const r of rows) {
    if (!r.product.isActive || !r.variant.isActive) {
      throw new OrderError(`${r.product.name} sudah tidak tersedia.`);
    }
  }

  // Batas beli per pembeli (dihitung per nomor WA, pesanan aktif).
  const limited = rows.filter((r) => r.product.limitPerCustomer);
  for (const r of limited) {
    const wanted = rows
      .filter((x) => x.product.id === r.product.id)
      .reduce((s, x) => s + (merged.get(x.variant.id) ?? 0), 0);
    const [{ bought }] = await db
      .select({ bought: sql<number>`coalesce(sum(${schema.orderItems.qty}), 0)::int` })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
      .where(
        and(
          eq(schema.orderItems.productId, r.product.id),
          eq(schema.orders.customerPhone, input.customerPhone),
          inArray(schema.orders.status, ACTIVE_STATUSES),
        ),
      );
    const limit = r.product.limitPerCustomer!;
    if (bought + wanted > limit) {
      const left = Math.max(0, limit - bought);
      throw new OrderError(
        `${r.product.name} dibatasi ${limit} per pembeli. Sisa jatah nomor ini: ${left}.`,
      );
    }
  }

  const subtotal = rows.reduce((s, r) => s + r.variant.price * (merged.get(r.variant.id) ?? 0), 0);
  const weight = rows.reduce((s, r) => s + r.variant.weightGrams * (merged.get(r.variant.id) ?? 0), 0);
  const ship = await quoteShipping(input.province, weight);
  const base = subtotal + ship.cost;
  const deadline = new Date(now.getTime() + settings.paymentHours * 3600_000);

  const result = await db.transaction(async (tx) => {
    for (const r of rows) {
      const qty = merged.get(r.variant.id)!;
      const ok = await tx
        .update(schema.variants)
        .set({ reserved: sql`${schema.variants.reserved} + ${qty}` })
        .where(
          and(
            eq(schema.variants.id, r.variant.id),
            sql`(${schema.variants.quota} is null or ${schema.variants.reserved} + ${qty} <= ${schema.variants.quota})`,
          ),
        )
        .returning({ reserved: schema.variants.reserved, quota: schema.variants.quota });
      if (ok.length === 0) {
        const left = r.variant.quota === null ? 0 : Math.max(0, r.variant.quota - r.variant.reserved);
        throw new OrderError(
          left > 0
            ? `Kuota ${r.product.name} (${r.variant.name}) tinggal ${left}.`
            : `Kuota ${r.product.name} (${r.variant.name}) sudah habis.`,
        );
      }
    }

    // Kode unik: total tidak boleh sama dengan pesanan lain yang masih menunggu pembayaran.
    await tx.execute(sql`select pg_advisory_xact_lock(724001)`);
    const min = Math.max(0, settings.uniqueMin);
    const max = Math.max(min, settings.uniqueMax);
    const taken = await tx
      .select({ total: schema.orders.total })
      .from(schema.orders)
      .where(
        and(inArray(schema.orders.status, OPEN_STATUSES), between(schema.orders.total, base + min, base + max)),
      );
    const takenSet = new Set(taken.map((t) => t.total - base));
    const free: number[] = [];
    for (let c = min; c <= max; c++) if (!takenSet.has(c)) free.push(c);
    if (free.length === 0) throw new OrderError("Sedang ramai, coba lagi sebentar.");
    const uniqueCode = free[randomInt(free.length)];

    let code = makeCode(now);
    for (let i = 0; i < 5; i++) {
      const exists = await tx
        .select({ id: schema.orders.id })
        .from(schema.orders)
        .where(eq(schema.orders.code, code));
      if (exists.length === 0) break;
      code = makeCode(now);
    }

    const [order] = await tx
      .insert(schema.orders)
      .values({
        code,
        token: makeToken(),
        customerId: input.customerId,
        batchId: batch.id,
        batchName: batch.name,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        recipientName: input.recipientName,
        recipientPhone: input.recipientPhone,
        province: input.province,
        city: input.city,
        district: input.district,
        postalCode: input.postalCode,
        addressDetail: input.addressDetail,
        note: input.note,
        courier: ship.courier,
        shippingEtd: ship.etd,
        weightGrams: weight,
        subtotal,
        shippingCost: ship.cost,
        uniqueCode,
        total: base + uniqueCode,
        paymentDeadline: deadline,
      })
      .returning();

    await tx.insert(schema.orderItems).values(
      rows.map((r) => ({
        orderId: order.id,
        productId: r.product.id,
        variantId: r.variant.id,
        productName: r.product.name,
        variantName: r.variant.name,
        image: r.product.images[0] ?? null,
        price: r.variant.price,
        qty: merged.get(r.variant.id)!,
        weightGrams: r.variant.weightGrams,
      })),
    );
    await tx.insert(schema.orderLogs).values({
      orderId: order.id,
      fromStatus: null,
      toStatus: "pending_payment",
      actor: input.customerId ? "Pembeli" : "Pembeli (tamu)",
      note: null,
    });
    return order;
  });

  return result;
}

/* ------------------------------------------------------------------ */
/* Transitions                                                         */
/* ------------------------------------------------------------------ */

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["awaiting_verification", "paid", "cancelled", "expired"],
  awaiting_verification: ["paid", "pending_payment", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["completed"],
  completed: [],
  expired: ["paid"],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return ALLOWED[from].includes(to);
}

export type TransitionExtra = {
  note?: string | null;
  paidToBank?: string | null;
  trackingNumber?: string | null;
  shippingCourier?: string | null;
  cancelReason?: string | null;
};

export async function transitionOrder(
  orderId: number,
  to: OrderStatus,
  actor: string,
  extra: TransitionExtra = {},
): Promise<Order> {
  const settings = await getSettings();
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId))
      .for("update");
    if (!order) throw new OrderError("Pesanan tidak ditemukan.");
    if (!canTransition(order.status, to)) {
      throw new OrderError(
        `Status ${STATUS_LABEL[order.status]} tidak bisa diubah ke ${STATUS_LABEL[to]}.`,
      );
    }
    const now = new Date();
    const patch: Partial<typeof schema.orders.$inferInsert> = { status: to, updatedAt: now };

    if (to === "paid") {
      if (order.status === "expired") await reserveQuota(tx, order.id);
      patch.paidAt = now;
      patch.verifiedBy = actor;
      patch.paidToBank = extra.paidToBank ?? null;
    }
    if (to === "pending_payment") {
      patch.paymentDeadline = new Date(now.getTime() + settings.paymentHours * 3600_000);
      patch.waClickedAt = null;
    }
    if (to === "shipped") {
      const resi = extra.trackingNumber?.trim();
      if (!resi) throw new OrderError("Nomor resi wajib diisi.");
      patch.trackingNumber = resi;
      patch.shippingCourier = extra.shippingCourier?.trim() || order.courier;
      patch.shippedAt = now;
    }
    if (to === "cancelled") {
      const reason = extra.cancelReason?.trim();
      if (!reason) throw new OrderError("Alasan pembatalan wajib diisi.");
      patch.cancelReason = reason;
    }
    if (to === "cancelled" || to === "expired") await releaseQuota(tx, order.id);

    const [updated] = await tx
      .update(schema.orders)
      .set(patch)
      .where(eq(schema.orders.id, order.id))
      .returning();
    await tx.insert(schema.orderLogs).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: to,
      actor,
      note: extra.note ?? extra.cancelReason ?? null,
    });
    return updated;
  });
}

export async function getOrderWithItems(where: { code: string } | { id: number }) {
  const [order] = await db
    .select()
    .from(schema.orders)
    .where("code" in where ? eq(schema.orders.code, where.code) : eq(schema.orders.id, where.id));
  if (!order) return null;
  const items = await db
    .select()
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, order.id))
    .orderBy(schema.orderItems.id);
  return { order, items };
}
