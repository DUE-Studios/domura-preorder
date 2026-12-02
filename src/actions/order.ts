"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { loadOrderForBuyer } from "@/lib/order-access";
import { OrderError, transitionOrder } from "@/lib/orders";

type Result = { ok: true } | { ok: false; error: string };

export async function recordWaClick(code: string, token: string, bankId: number | null): Promise<Result> {
  const data = await loadOrderForBuyer(code, token);
  if (!data) return { ok: false, error: "Pesanan tidak ditemukan." };
  const { order } = data;
  let validBank: number | null = null;
  if (bankId) {
    const [bank] = await db
      .select({ id: schema.bankAccounts.id })
      .from(schema.bankAccounts)
      .where(and(eq(schema.bankAccounts.id, bankId), eq(schema.bankAccounts.isActive, true)));
    validBank = bank?.id ?? null;
  }
  try {
    if (order.status === "pending_payment") {
      await transitionOrder(order.id, "awaiting_verification", order.customerId ? "Pembeli" : "Pembeli (tamu)", {
        note: "Membuka WhatsApp untuk kirim bukti bayar",
      });
    }
    if (order.status === "pending_payment" || order.status === "awaiting_verification") {
      await db
        .update(schema.orders)
        .set({ waClickedAt: new Date(), bankAccountId: validBank ?? order.bankAccountId, updatedAt: new Date() })
        .where(eq(schema.orders.id, order.id));
    }
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, error: err.message };
    throw err;
  }
  revalidatePath(`/pesanan/${order.code}`);
  return { ok: true };
}

export async function cancelByBuyer(code: string, token: string): Promise<Result> {
  const data = await loadOrderForBuyer(code, token);
  if (!data) return { ok: false, error: "Pesanan tidak ditemukan." };
  if (data.order.status !== "pending_payment") {
    return { ok: false, error: "Pesanan ini tidak bisa dibatalkan sendiri. Hubungi admin lewat WhatsApp." };
  }
  try {
    await transitionOrder(data.order.id, "cancelled", "Pembeli", { cancelReason: "Dibatalkan pembeli" });
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, error: err.message };
    throw err;
  }
  revalidatePath(`/pesanan/${data.order.code}`);
  return { ok: true };
}
