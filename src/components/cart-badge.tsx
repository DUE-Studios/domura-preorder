"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart-store";

export function CartBadge() {
  const { count } = useCart();
  return (
    <Link
      href="/keranjang"
      className="relative grid h-11 w-11 place-items-center rounded-full bg-cream-50 text-ink-900 shadow-soft transition hover:bg-cream-200 active:scale-95"
      aria-label={count ? `Keranjang, ${count} barang` : "Keranjang"}
    >
      <ShoppingBag size={20} strokeWidth={1.75} />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-orange-500 px-1 text-[0.7rem] font-semibold leading-5 text-white">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
