import "server-only";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Batch, Product, Variant } from "@/db/schema";
import { batchPhase, type BatchPhase } from "./batches";

export type ProductCardData = {
  id: number;
  slug: string;
  name: string;
  category: string;
  image: string | null;
  minPrice: number;
  maxPrice: number;
  left: number | null; // null = tanpa batas kuota
  phase: BatchPhase;
};

export function variantLeft(v: Pick<Variant, "quota" | "reserved">) {
  return v.quota === null ? null : Math.max(0, v.quota - v.reserved);
}

function summarize(p: Product, vs: Variant[], phase: BatchPhase): ProductCardData {
  const active = vs.filter((v) => v.isActive);
  const prices = active.map((v) => v.price);
  const lefts = active.map(variantLeft);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    image: p.images[0] ?? null,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    left: lefts.some((l) => l === null) ? null : lefts.reduce<number>((s, l) => s + (l ?? 0), 0),
    phase,
  };
}

export async function getStorefront() {
  const now = new Date();
  const batches = await db
    .select()
    .from(schema.batches)
    .where(ne(schema.batches.status, "draft"))
    .orderBy(asc(schema.batches.closeAt));
  const withPhase = batches.map((b) => ({ ...b, phase: batchPhase(b, now) }));
  const visible = withPhase.filter((b) => b.phase === "open" || b.phase === "upcoming");
  const ids = visible.map((b) => b.id);
  if (ids.length === 0) return { batches: visible, products: [] as (ProductCardData & { batchId: number })[] };

  const products = await db
    .select()
    .from(schema.products)
    .where(and(inArray(schema.products.batchId, ids), eq(schema.products.isActive, true)))
    .orderBy(asc(schema.products.sortOrder), asc(schema.products.id));
  const variants = products.length
    ? await db
        .select()
        .from(schema.variants)
        .where(inArray(schema.variants.productId, products.map((p) => p.id)))
    : [];
  const phaseOf = new Map(visible.map((b) => [b.id, b.phase]));
  return {
    batches: visible,
    products: products
      .map((p) => ({
        ...summarize(
          p,
          variants.filter((v) => v.productId === p.id),
          phaseOf.get(p.batchId!)!,
        ),
        batchId: p.batchId!,
      }))
      .filter((p) => p.maxPrice > 0),
  };
}

export async function getProductBySlug(slug: string) {
  const [row] = await db
    .select({ product: schema.products, batch: schema.batches })
    .from(schema.products)
    .leftJoin(schema.batches, eq(schema.batches.id, schema.products.batchId))
    .where(eq(schema.products.slug, slug));
  if (!row || !row.product.isActive) return null;
  const variants = await db
    .select()
    .from(schema.variants)
    .where(and(eq(schema.variants.productId, row.product.id), eq(schema.variants.isActive, true)))
    .orderBy(asc(schema.variants.sortOrder), asc(schema.variants.id));
  const phase: BatchPhase = row.batch ? batchPhase(row.batch) : "draft";
  return { product: row.product, batch: row.batch as Batch | null, variants, phase };
}

export type CartLineInfo = {
  variantId: number;
  productId: number;
  slug: string;
  productName: string;
  variantName: string;
  image: string | null;
  price: number;
  weightGrams: number;
  left: number | null;
  limitPerCustomer: number | null;
  batchId: number | null;
  batchName: string | null;
  phase: BatchPhase;
  available: boolean;
};

export async function getCartLines(variantIds: number[]): Promise<CartLineInfo[]> {
  const ids = [...new Set(variantIds.filter((n) => Number.isInteger(n)))].slice(0, 50);
  if (ids.length === 0) return [];
  const rows = await db
    .select({ variant: schema.variants, product: schema.products, batch: schema.batches })
    .from(schema.variants)
    .innerJoin(schema.products, eq(schema.products.id, schema.variants.productId))
    .leftJoin(schema.batches, eq(schema.batches.id, schema.products.batchId))
    .where(inArray(schema.variants.id, ids));
  const now = new Date();
  return rows.map(({ variant, product, batch }) => {
    const phase: BatchPhase = batch ? batchPhase(batch, now) : "draft";
    return {
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      variantName: variant.name,
      image: product.images[0] ?? null,
      price: variant.price,
      weightGrams: variant.weightGrams,
      left: variantLeft(variant),
      limitPerCustomer: product.limitPerCustomer,
      batchId: batch?.id ?? null,
      batchName: batch?.name ?? null,
      phase,
      available: product.isActive && variant.isActive && phase === "open",
    };
  });
}
