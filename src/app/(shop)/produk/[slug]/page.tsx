import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getProductBySlug, variantLeft } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { PHASE_LABEL } from "@/lib/batches";
import { Doodle } from "@/components/ui";
import { ProductGallery } from "./gallery";
import { BuyBox } from "./buy-box";

export async function generateMetadata({ params }: PageProps<"/produk/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) return { title: "Produk tidak ditemukan" };
  return {
    title: data.product.name,
    description: data.product.description.slice(0, 150),
    openGraph: { images: data.product.images[0] && !data.product.images[0].endsWith(".svg") ? [data.product.images[0]] : [] },
  };
}

export default async function ProductPage({ params }: PageProps<"/produk/[slug]">) {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();
  const { product, batch, variants, phase } = data;

  return (
    <div className="relative mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 sm:pt-8 md:pb-12">
      <Doodle name="flower" className="absolute right-4 top-2 hidden w-16 md:block" />
      <Link href="/#katalog" className="btn btn-ghost -ml-3 mb-3">
        <ArrowLeft size={18} strokeWidth={2.6} /> Katalog
      </Link>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductGallery images={product.images} name={product.name} />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-ink-500">{product.category}</p>
          <h1 className="mt-1 text-[2rem] font-semibold leading-tight sm:text-[2.4rem]">{product.name}</h1>

          {batch ? (
            <div className="mt-4 rounded-2xl border-2 border-line bg-cream-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-display font-semibold">{batch.name}</p>
                <span className={`chip ${phase === "open" ? "bg-orange-400" : "bg-khaki-300"}`}>{PHASE_LABEL[phase]}</span>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="font-bold text-ink-500">{phase === "upcoming" ? "Dibuka" : "Tutup PO"}</dt>
                  <dd className="font-extrabold">{formatDate(phase === "upcoming" ? batch.openAt : batch.closeAt)}</dd>
                </div>
                <div>
                  <dt className="font-bold text-ink-500">Estimasi kirim</dt>
                  <dd className="font-extrabold">{formatDate(batch.shipEstimate)}</dd>
                </div>
              </dl>
            </div>
          ) : null}

          <BuyBox
            phase={phase}
            limit={product.limitPerCustomer}
            variants={variants.map((v) => ({
              id: v.id,
              name: v.name,
              price: v.price,
              weightGrams: v.weightGrams,
              left: variantLeft(v),
            }))}
          />

          <div className="mt-8">
            <h2 className="text-xl font-semibold">Detail barang</h2>
            <div className="mt-2 whitespace-pre-line leading-relaxed text-ink-700">{product.description}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
