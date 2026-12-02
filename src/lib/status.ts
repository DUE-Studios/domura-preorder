import type { OrderStatus } from "@/db/schema";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Menunggu Pembayaran",
  awaiting_verification: "Menunggu Verifikasi",
  paid: "Lunas",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
};

/** Statuses that hold quota (stock reserved). */
export const ACTIVE_STATUSES: OrderStatus[] = [
  "pending_payment",
  "awaiting_verification",
  "paid",
  "processing",
  "shipped",
  "completed",
];

/** Statuses waiting for money; their totals must stay unique. */
export const OPEN_STATUSES: OrderStatus[] = ["pending_payment", "awaiting_verification"];

export const PAID_STATUSES: OrderStatus[] = ["paid", "processing", "shipped", "completed"];

export const STATUS_TONE: Record<OrderStatus, "wait" | "info" | "good" | "muted" | "bad"> = {
  pending_payment: "wait",
  awaiting_verification: "info",
  paid: "good",
  processing: "good",
  shipped: "good",
  completed: "good",
  expired: "muted",
  cancelled: "bad",
};
