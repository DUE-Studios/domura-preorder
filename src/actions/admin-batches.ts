"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { fromWibInput } from "@/lib/format";

export type BatchFormState = { error?: string; ok?: string } | undefined;

export async function saveBatch(_: BatchFormState, fd: FormData): Promise<BatchFormState> {
  await requireAdmin();
  const id = Number(fd.get("id") || 0);
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const status = String(fd.get("status") ?? "draft");
  const openAt = fromWibInput(String(fd.get("openAt") ?? ""));
  const closeAt = fromWibInput(String(fd.get("closeAt") ?? ""));
  const shipEstimate = fromWibInput(String(fd.get("shipEstimate") ?? ""));
  if (name.length < 3) return { error: "Nama batch minimal 3 huruf." };
  if (!["draft", "active", "done"].includes(status)) return { error: "Status tidak valid." };
  if (!openAt || !closeAt || !shipEstimate) return { error: "Isi tanggal buka, tutup, dan estimasi kirim." };
  if (closeAt <= openAt) return { error: "Tanggal tutup harus setelah tanggal buka." };
  if (shipEstimate < closeAt) return { error: "Estimasi kirim tidak boleh sebelum PO ditutup." };
  const values = { name, description, status: status as "draft" | "active" | "done", openAt, closeAt, shipEstimate };
  let savedId = id;
  if (id) {
    await db.update(schema.batches).set(values).where(eq(schema.batches.id, id));
  } else {
    const [b] = await db.insert(schema.batches).values(values).returning({ id: schema.batches.id });
    savedId = b.id;
  }
  revalidatePath("/admin/batch");
  revalidatePath("/");
  if (!id) redirect(`/admin/batch/${savedId}?baru=1`);
  return { ok: "Batch tersimpan." };
}

export async function closeBatchNow(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  await db.update(schema.batches).set({ closeAt: new Date() }).where(eq(schema.batches.id, id));
  revalidatePath(`/admin/batch/${id}`);
  revalidatePath("/");
}

export async function deleteBatch(fd: FormData) {
  await requireAdmin("owner");
  const id = Number(fd.get("id"));
  const [{ n }] = await db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.batchId, id));
  if (n > 0) redirect(`/admin/batch/${id}?err=ada-pesanan`);
  await db.delete(schema.batches).where(eq(schema.batches.id, id));
  revalidatePath("/admin/batch");
  redirect("/admin/batch");
}
