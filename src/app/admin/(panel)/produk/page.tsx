import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { rupiah } from "@/lib/format";
import { ProductImage, cx } from "@/components/ui";

export const metadata: Metadata = { title: "Produk" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/produk">) {
  await requireAdmin();
  const sp = await searchParams;
  const batchFilter = typeof sp.batch === "string" && /^\d+$/.test(sp.batch) ? Number(sp.batch) : null;
  const [rows, variants, batches] = await Promise.all([
    db
      .select({ p: schema.products, batchName: schema.batches.name })
      .from(schema.products)
      .leftJoin(schema.batches, eq(schema.batches.id, schema.products.batchId))
      .where(batchFilter ? eq(schema.products.batchId, batchFilter) : undefined)
      .orderBy(desc(schema.products.isActive), asc(schema.products.sortOrder), asc(schema.products.id)),
    db.select().from(schema.variants),
    db.select({ id: schema.batches.id, name: schema.batches.name }).from(schema.batches).orderBy(desc(schema.batches.openAt)),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Produk</h1>
          <p className="mt-1 font-semibold text-ink-500">{rows.length} produk</p>
        </div>
        <Link href={`/admin/produk/baru${batchFilter ? `?batch=${batchFilter}` : ""}`} className="btn btn-primary btn-sm">
          <Plus size={16} strokeWidth={2.6} /> Produk baru
        </Link>
      </div>
      <nav className="hide-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
        <Link href="/admin/produk" className={cx("flex-none rounded-xl border-2 px-3.5 py-1.5 text-sm font-bold", !batchFilter ? "border-ink-900 bg-orange-400" : "border-transparent bg-cream-200")}>Semua</Link>
        {batches.map((b) => (
          <Link key={b.id} href={`/admin/produk?batch=${b.id}`} className={cx("flex-none rounded-xl border-2 px-3.5 py-1.5 text-sm font-bold", batchFilter === b.id ? "border-ink-900 bg-orange-400" : "border-transparent bg-cream-200")}>
            {b.name}
          </Link>
        ))}
      </nav>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ p, batchName }) => {
          const vs = variants.filter((v) => v.productId === p.id && v.isActive);
          const prices = vs.map((v) => v.price);
          const reserved = vs.reduce((s, v) => s + v.reserved, 0);
          const quota = vs.some((v) => v.quota === null) ? null : vs.reduce((s, v) => s + (v.quota ?? 0), 0);
          return (
            <Link key={p.id} href={`/admin/produk/${p.id}`} className={cx("card flex gap-4 p-4 transition hover:-translate-y-0.5", !p.isActive && "opacity-60")}>
              <ProductImage src={p.images[0]} alt="" sizes="80px" className="h-20 w-20 flex-none rounded-2xl border-2 border-ink-900 bg-peach-200" />
              <div className="min-w-0 text-sm">
                <p className="truncate font-display text-base font-semibold">{p.name}</p>
                <p className="font-semibold text-ink-500">{batchName ?? "Tanpa batch"}{p.isActive ? "" : " · nonaktif"}</p>
                <p className="mt-1 font-bold">{prices.length ? `${rupiah(Math.min(...prices))}${Math.max(...prices) !== Math.min(...prices) ? "+" : ""}` : "Tanpa varian"}</p>
                <p className="font-semibold text-ink-500">
                  {vs.length} varian · dipesan {reserved}{quota !== null ? ` / ${quota}` : ""}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
