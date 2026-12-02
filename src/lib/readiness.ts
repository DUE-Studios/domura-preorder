import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./settings";
import { PLACEHOLDER_WA } from "./settings-defaults";

/** Toko baru bisa menerima pesanan jika nomor WA admin dan minimal satu rekening sudah diisi. */
export async function storeReadiness() {
  const settings = await getSettings();
  const banks = await db
    .select({ id: schema.bankAccounts.id })
    .from(schema.bankAccounts)
    .where(eq(schema.bankAccounts.isActive, true));
  const missing: string[] = [];
  if (!settings.waAdmin || settings.waAdmin === PLACEHOLDER_WA) missing.push("nomor WhatsApp admin");
  if (banks.length === 0) missing.push("rekening bank");
  return { ready: missing.length === 0, missing };
}
