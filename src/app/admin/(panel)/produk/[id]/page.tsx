import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { deleteProduct } from "@/actions/admin-products";
import { Notice } from "@/components/ui";
import { ProductEditor } from "./product-editor";

export const metadata: Metadata = { title: "Produk" };

export default async function ProductEditPage({ params, searchParams }: PageProps<"/admin/produk/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "baru";
  const product = isNew
    ? null
    : Number.isInteger(Number(id))
      ? (await db.select().from(schema.products).where(eq(schema.products.id, Number(id))))[0]
      : undefined;
  if (!isNew && !product) notFound();
  const [variants, batches, categories] = await Promise.all([
    product
      ? db.select().from(schema.variants).where(eq(schema.variants.productId, product.id)).orderBy(asc(schema.variants.sortOrder), asc(schema.variants.id))
      : Promise.resolve([]),
    db.select({ id: schema.batches.id, name: schema.batches.name, status: schema.batches.status }).from(schema.batches).orderBy(desc(schema.batches.openAt)),
    db.selectDistinct({ c: schema.products.category }).from(schema.products),
  ]);
  const presetBatch = typeof sp.batch === "string" && /^\d+$/.test(sp.batch) ? Number(sp.batch) : (batches.find((b) => b.status === "active")?.id ?? null);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/produk" className="btn btn-ghost -ml-3 mb-2">
        <ArrowLeft size={18} strokeWidth={2.6} /> Produk
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{product ? product.name : "Produk baru"}</h1>
        {product ? (
          <Link href={`/produk/${product.slug}`} target="_blank" className="btn btn-ghost btn-sm">
            <ExternalLink size={16} /> Lihat di toko
          </Link>
        ) : null}
      </div>
      {sp.baru ? <Notice tone="good" className="mt-4">Produk dibuat.</Notice> : null}
      {sp.err === "ada-pesanan" ? <Notice tone="bad" className="mt-4">Produk ini masih punya pesanan aktif, jadi tidak bisa dihapus. Nonaktifkan saja.</Notice> : null}

      <ProductEditor
        key={product?.id ?? "new"}
        categories={categories.map((c) => c.c).sort()}
        batches={batches.map((b) => ({ id: b.id, name: b.name }))}
        initial={{
          id: product?.id ?? 0,
          name: product?.name ?? "",
          slug: product?.slug ?? "",
          category: product?.category ?? "",
          description: product?.description ?? "",
          batchId: product ? product.batchId : presetBatch,
          limitPerCustomer: product?.limitPerCustomer ?? null,
          isActive: product?.isActive ?? true,
          sortOrder: product?.sortOrder ?? 0,
          images: product?.images ?? [],
          variants: variants.length
            ? variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, price: v.price, weightGrams: v.weightGrams, quota: v.quota, isActive: v.isActive, reserved: v.reserved }))
            : [{ name: "Standar", sku: "", price: 0, weightGrams: 200, quota: null, isActive: true, reserved: 0 }],
        }}
      />

      {product ? (
        <form action={deleteProduct} className="mt-8 border-t-2 border-line pt-6">
          <input type="hidden" name="id" value={product.id} />
          <p className="text-sm font-semibold text-ink-500">Hapus permanen hanya bisa jika tidak ada pesanan aktif. Pesanan lama tetap menyimpan nama & harga produk.</p>
          <button type="submit" className="btn btn-ghost btn-sm mt-2 text-berry-600">Hapus produk</button>
        </form>
      ) : null}
    </div>
  );
}
