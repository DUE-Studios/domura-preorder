import "server-only";
import { cache } from "react";
import { db, schema } from "@/db";
import { DEFAULT_SETTINGS, type StoreSettings } from "./settings-defaults";

export const getSettings = cache(async (): Promise<StoreSettings> => {
  const rows = await db.select().from(schema.settings);
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (!(row.key in DEFAULT_SETTINGS)) continue;
    // jsonb round-trips can turn numeric-looking strings (e.g. phone numbers) into numbers; coerce back.
    const fallback = DEFAULT_SETTINGS[row.key as keyof StoreSettings];
    const v = row.value;
    if (typeof fallback === "number") {
      const n = Number(v);
      merged[row.key] = Number.isFinite(n) ? n : fallback;
    } else {
      merged[row.key] = v === null || v === undefined ? fallback : String(v);
    }
  }
  return merged as StoreSettings;
});

export async function saveSettings(values: Partial<StoreSettings>) {
  for (const [key, value] of Object.entries(values)) {
    if (!(key in DEFAULT_SETTINGS) || value === undefined) continue;
    await db
      .insert(schema.settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
  }
}
