"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { OrderError, transitionOrder } from "@/lib/orders";
import { STATUS_LABEL } from "@/lib/status";
import type { OrderStatus } from "@/db/schema";

export type AdminOrderState = { error?: string; ok?: string } | undefined;

export async function adminUpdateOrder(_: AdminOrderState, fd: FormData): Promise<AdminOrderState> {
  const admin = await requireAdmin();
  const id = Number(fd.get("id"));
  const to = String(fd.get("to")) as OrderStatus;
  if (!Number.isInteger(id) || !(to in STATUS_LABEL)) return { error: "Permintaan tidak valid." };
  const str = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" && v.trim() ? v.trim() : null;
  };
  try {
    await transitionOrder(id, to, `Admin: ${admin.name}`, {
      paidToBank: str("paidToBank"),
      trackingNumber: str("trackingNumber"),
      shippingCourier: str("shippingCourier"),
      cancelReason: str("cancelReason"),
      note: str("note"),
    });
  } catch (err) {
    if (err instanceof OrderError) return { error: err.message };
    console.error(err);
    return { error: "Gagal mengubah status. Coba lagi." };
  }
  revalidatePath(`/admin/pesanan/${id}`);
  revalidatePath("/admin/pesanan");
  return { ok: `Status diubah ke ${STATUS_LABEL[to]}.` };
}
