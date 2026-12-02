import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getCustomer } from "./auth";
import { getOrderWithItems } from "./orders";

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Pembeli boleh melihat pesanan bila punya token link-nya, atau pesanan itu milik akunnya. */
export async function loadOrderForBuyer(code: string, token: string | null | undefined) {
  const data = await getOrderWithItems({ code });
  if (!data) return null;
  if (token && safeEqual(token, data.order.token)) return data;
  const customer = await getCustomer();
  if (customer && data.order.customerId === customer.id) return data;
  return null;
}
