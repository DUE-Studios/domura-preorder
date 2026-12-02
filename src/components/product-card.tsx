import Link from "next/link";
import type { ProductCardData } from "@/lib/catalog";
import { rupiah } from "@/lib/format";
import { ProductImage, cx } from "./ui";

export function ProductCard({ p, index = 0 }: { p: ProductCardData; index?: number }) {
  const soldOut = p.left === 0;
  const low = p.left !== null && p.left > 0 && p.left <= 10;
  return (
    <Link
      href={`/produk/${p.slug}`}
      className="group rise block"
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
    >
      <div className="relative overflow-hidden rounded-[1.6rem] border-2 border-ink-900 bg-peach-200 shadow-[0_4px_0_0_#4a2c1a] transition group-hover:-translate-y-0.5 group-hover:shadow-[0_6px_0_0_#4a2c1a] group-active:translate-y-0.5 group-active:shadow-[0_2px_0_0_#4a2c1a]">
        <ProductImage src={p.image} alt={p.name} className={cx("aspect-square", soldOut && "opacity-60 grayscale-[.4]")} />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {p.phase === "upcoming" ? <span className="chip bg-cream-50 text-ink-900">Segera</span> : null}
          {soldOut ? <span className="chip bg-ink-900 text-cream-50">Kuota habis</span> : null}
          {low ? <span className="chip bg-cream-50 text-rust-600">Sisa {p.left}</span> : null}
        </div>
      </div>
      <div className="px-1 pt-3">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-500">{p.category}</p>
        <h3 className="mt-0.5 font-display text-[1.05rem] font-semibold leading-snug">{p.name}</h3>
        <p className="mt-1 font-extrabold text-rust-600">
          {p.minPrice === p.maxPrice ? rupiah(p.minPrice) : `${rupiah(p.minPrice)} – ${rupiah(p.maxPrice)}`}
        </p>
      </div>
    </Link>
  );
}
