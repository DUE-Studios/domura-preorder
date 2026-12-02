"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, ne, sum } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";

export type ProductFormState = { error?: string; ok?: string } | undefined;

const variantSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, "Nama varian wajib diisi").max(40),
  sku: z.string().trim().max(40).default(""),
  price: z.number().int("Harga harus angka bulat").min(0).max(100_000_000),
  weightGrams: z.number().int("Berat harus angka bulat").min(1, "Berat minimal 1 gram").max(100_000),
  quota: z.number().int().min(0).nullable(),
  isActive: z.boolean().default(true),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Nama produk minimal 2 huruf").max(100),
  slug: z.string().trim().max(60),
  category: z.string().trim().min(1, "Kategori wajib diisi").max(40),
  description: z.string().trim().max(4000),
  batchId: z.number().int().positive().nullable(),
  limitPerCustomer: z.number().int().positive().nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  images: z.array(z.string().max(500)).max(8, "Maksimal 8 foto"),
  variants: z.array(variantSchema).min(1, "Minimal satu varian"),
});

function num(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  const n = Number(s.replace(/[^\d-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export async function saveProduct(_: ProductFormState, fd: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const id = Number(fd.get("id") || 0);
  let images: unknown = [];
  let variants: unknown = [];
  try {
    images = JSON.parse(String(fd.get("images") ?? "[]"));
    variants = JSON.parse(String(fd.get("variants") ?? "[]"));
  } catch {
    return { error: "Data form rusak, muat ulang halaman." };
  }
  const parsed = productSchema.safeParse({
    name: fd.get("name"),
    slug: String(fd.get("slug") ?? ""),
    category: fd.get("category"),
    description: String(fd.get("description") ?? ""),
    batchId: num(fd.get("batchId")),
    limitPerCustomer: num(fd.get("limitPerCustomer")),
    isActive: fd.get("isActive") === "on",
    sortOrder: num(fd.get("sortOrder")) ?? 0,
    images,
    variants,
  });
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { error: i.message };
  }
  const d = parsed.data;
  const slug = slugify(d.slug || d.name) || `produk-${Date.now()}`;
  const [dupe] = await db
    .select({ id: schema.products.id })
    .from(schema.products)
    .where(id ? and(eq(schema.products.slug, slug), ne(schema.products.id, id)) : eq(schema.products.slug, slug));
  if (dupe) return { error: `Slug "${slug}" sudah dipakai produk lain. Ganti slug-nya.` };

  const existing = id ? await db.select().from(schema.variants).where(eq(schema.variants.productId, id)) : [];
  for (const v of d.variants) {
    if (!v.id) continue;
    const old = existing.find((e) => e.id === v.id);
    if (!old) return { error: "Varian tidak dikenal, muat ulang halaman." };
    if (v.quota !== null && v.quota < old.reserved) {
      return { error: `Kuota ${v.name} tidak boleh di bawah jumlah yang sudah dipesan (${old.reserved}).` };
    }
  }

  const productValues = {
    name: d.name,
    slug,
    category: d.category,
    description: d.description,
    batchId: d.batchId,
    limitPerCustomer: d.limitPerCustomer,
    isActive: d.isActive,
    sortOrder: d.sortOrder,
    images: d.images,
  };

  const productId = await db.transaction(async (tx) => {
    let pid = id;
    if (id) {
      await tx.update(schema.products).set(productValues).where(eq(schema.products.id, id));
    } else {
      const [p] = await tx.insert(schema.products).values(productValues).returning({ id: schema.products.id });
      pid = p.id;
    }
    const keep = new Set<number>();
    for (const [i, v] of d.variants.entries()) {
      const values = { name: v.name, sku: v.sku, price: v.price, weightGrams: v.weightGrams, quota: v.quota, isActive: v.isActive, sortOrder: i };
      if (v.id) {
        keep.add(v.id);
        await tx.update(schema.variants).set(values).where(and(eq(schema.variants.id, v.id), eq(schema.variants.productId, pid)));
      } else {
        await tx.insert(schema.variants).values({ ...values, productId: pid });
      }
    }
    // Varian yang dihapus: nonaktifkan jika pernah dipesan, selain itu hapus.
    const removed = existing.filter((e) => !keep.has(e.id));
    if (removed.length) {
      const used = await tx
        .select({ variantId: schema.orderItems.variantId })
        .from(schema.orderItems)
        .where(inArray(schema.orderItems.variantId, removed.map((r) => r.id)));
      const usedIds = new Set(used.map((u) => u.variantId));
      for (const r of removed) {
        if (usedIds.has(r.id) || r.reserved > 0) {
          await tx.update(schema.variants).set({ isActive: false }).where(eq(schema.variants.id, r.id));
        } else {
          await tx.delete(schema.variants).where(eq(schema.variants.id, r.id));
        }
      }
    }
    return pid;
  });

  revalidatePath("/admin/produk");
  revalidatePath("/");
  revalidatePath(`/produk/${slug}`);
  if (!id) redirect(`/admin/produk/${productId}?baru=1`);
  return { ok: "Produk tersimpan." };
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const [{ total }] = await db.select({ total: sum(schema.variants.reserved) }).from(schema.variants).where(eq(schema.variants.productId, id));
  if (Number(total ?? 0) > 0) redirect(`/admin/produk/${id}?err=ada-pesanan`);
  await db.delete(schema.products).where(eq(schema.products.id, id));
  revalidatePath("/admin/produk");
  revalidatePath("/");
  redirect("/admin/produk");
}

const MAX_UPLOAD = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export async function uploadProductImage(fd: FormData): Promise<{ url: string } | { error: string }> {
  await requireAdmin();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Pilih file gambar." };
  const ext = TYPES[file.type];
  if (!ext) return { error: "Format harus JPG, PNG, WEBP, atau GIF." };
  if (file.size > MAX_UPLOAD) return { error: "Ukuran maksimal 4 MB per foto." };
  const name = `products/${randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    const { put } = await import("@vercel/blob");
    try {
      const blob = await put(name, file, { access: "public", contentType: file.type, addRandomSuffix: false });
      return { url: blob.url };
    } catch (err) {
      console.error("blob upload failed", err);
      return { error: "Upload ke Vercel Blob gagal. Pastikan Blob store bertipe public dan terhubung ke project." };
    }
  }
  if (process.env.NODE_ENV === "production") {
    return { error: "Penyimpanan foto belum diatur. Hubungkan Vercel Blob ke project ini." };
  }
  // Mode lokal: simpan di public/uploads.
  const { mkdir, writeFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const dir = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name.split("/")[1]), Buffer.from(await file.arrayBuffer()));
  return { url: `/uploads/${name}` };
}
