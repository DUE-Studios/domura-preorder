import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { defaultRateFor } from "./provinces";

export type ShippingQuote = { courier: string; cost: number; etd: string; billableKg: number };

/**
 * Ongkir = berat ditagih (dibulatkan ke atas per kg, minimal 1 kg) x tarif per kg provinsi tujuan.
 * Tarif diatur admin di Pengaturan > Ongkir.
 */
export async function quoteShipping(province: string, weightGrams: number): Promise<ShippingQuote> {
  const [rate] = await db
    .select()
    .from(schema.shippingRates)
    .where(eq(schema.shippingRates.province, province));
  const r = rate ?? defaultRateFor(province);
  const billableKg = Math.max(1, Math.ceil(weightGrams / 1000));
  return { courier: "Reguler", cost: billableKg * r.ratePerKg, etd: r.etd, billableKg };
}
