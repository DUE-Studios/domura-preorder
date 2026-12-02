"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Trash2 } from "lucide-react";
import { rupiah } from "@/lib/format";
import { useCartLines, type ResolvedLine } from "@/components/use-cart-lines";
import { QtyStepper } from "@/components/client-ui";
import { EmptyState, Notice, ProductImage } from "@/components/ui";

export function CartView() {
  const { cart, lines, missing, loading, failed, empty } = useCartLines();

  // Barang yang sudah dihapus admin tidak perlu dibiarkan di keranjang.
  useEffect(() => {
    missing.forEach((m) => cart.remove(m.variantId));
  }, [missing, cart]);

  if (empty) {
    return (
      <div className="mt-6">
        <EmptyState title="Keranjangmu masih kosong" action={<Link href="/#katalog" className="btn btn-primary">Lihat barang PO</Link>}>
          Pilih barang dari batch yang sedang buka, kuotanya terbatas.
        </EmptyState>
      </div>
    );
  }
  if (failed) return <Notice tone="bad" className="mt-6">Keranjang gagal dimuat. Periksa koneksi lalu muat ulang halaman.</Notice>;
  if (loading) return <div className="mt-6 h-40 animate-pulse rounded-[1.75rem] bg-cream-200" />;

  const groups = new Map<number | null, ResolvedLine[]>();
  for (const l of lines) groups.set(l.batchId, [...(groups.get(l.batchId) ?? []), l]);
  const multi = groups.size > 1;

  return (
    <div className="mt-5 space-y-6">
      {multi ? (
        <Notice tone="warn">
          Keranjangmu berisi barang dari beberapa batch. Satu pesanan hanya untuk satu batch, jadi checkout per batch, ya.
        </Notice>
      ) : null}
      {[...groups.entries()].map(([batchId, group]) => {
        const subtotal = group.reduce((s, l) => s + l.price * l.qty, 0);
        const blocked = group.some((l) => l.problem);
        return (
          <section key={batchId ?? "none"} className="card overflow-hidden">
            <header className="flex items-center justify-between gap-3 border-b-2 border-line bg-cream-200 px-5 py-3">
              <p className="font-display font-semibold">{group[0].batchName ?? "Tanpa batch"}</p>
              <span className="text-sm font-bold text-ink-500">{group.reduce((s, l) => s + l.qty, 0)} barang</span>
            </header>
            <ul className="divide-y-2 divide-line/60">
              {group.map((l) => (
                <li key={l.variantId} className="flex gap-4 p-4 sm:p-5">
                  <Link href={`/produk/${l.slug}`} className="flex-none">
                    <ProductImage src={l.image} alt={l.productName} sizes="96px" className="h-20 w-20 rounded-2xl border-2 border-ink-900 bg-peach-200 sm:h-24 sm:w-24" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/produk/${l.slug}`} className="font-display text-lg font-semibold leading-tight hover:underline">
                          {l.productName}
                        </Link>
                        {l.variantName !== "Standar" ? <p className="text-sm font-bold text-ink-500">{l.variantName}</p> : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => cart.remove(l.variantId)}
                        className="grid h-9 w-9 flex-none place-items-center rounded-full text-ink-500 hover:bg-cream-200 hover:text-berry-600"
                        aria-label={`Hapus ${l.productName}`}
                      >
                        <Trash2 size={18} strokeWidth={2.3} />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <QtyStepper
                        size="sm"
                        value={l.qty}
                        max={Math.min(99, l.left ?? 99, l.limitPerCustomer ?? 99)}
                        onChange={(n) => cart.setQty(l.variantId, Math.max(1, n))}
                      />
                      <p className="font-extrabold">{rupiah(l.price * l.qty)}</p>
                    </div>
                    {l.problem ? <p className="mt-2 text-sm font-bold text-berry-600">{l.problem}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
            <footer className="flex flex-col gap-3 border-t-2 border-line bg-cream-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-ink-500">Subtotal (belum ongkir)</p>
                <p className="font-display text-2xl font-semibold">{rupiah(subtotal)}</p>
              </div>
              {blocked ? (
                <p className="text-sm font-bold text-berry-600 sm:max-w-56 sm:text-right">Perbaiki barang yang bertanda merah dulu.</p>
              ) : (
                <Link href={batchId ? `/checkout?batch=${batchId}` : "/checkout"} className="btn btn-primary">
                  Checkout{multi ? " batch ini" : ""}
                </Link>
              )}
            </footer>
          </section>
        );
      })}
    </div>
  );
}
