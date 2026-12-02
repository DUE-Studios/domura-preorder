"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart-store";

export function CartBadge() {
  const { count } = useCart();
  return (
    <Link
      href="/keranjang"
      className="relative grid h-11 w-11 place-items-center rounded-full border-2 border-ink-900 bg-orange-400 shadow-[0_2px_0_0_#4a2c1a] transition active:translate-y-0.5 active:shadow-none"
      aria-label={count ? `Keranjang, ${count} barang` : "Keranjang"}
    >
      <ShoppingBag size={20} strokeWidth={2.4} />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ink-900 bg-cream-50 px-1 text-[0.7rem] font-extrabold leading-4">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
