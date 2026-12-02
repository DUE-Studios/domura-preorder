"use client";

import { useEffect, useMemo, useState } from "react";
import type { CartLineInfo } from "@/lib/catalog";
import { useCart } from "./cart-store";

export type ResolvedLine = CartLineInfo & { qty: number; problem: string | null };

export function useCartLines(batchFilter?: number | null) {
  const cart = useCart();
  const key = cart.lines.map((l) => l.variantId).sort((a, b) => a - b).join(",");
  const [info, setInfo] = useState<{ key: string; lines: CartLineInfo[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: key.split(",").map(Number) }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { lines: CartLineInfo[] }) => {
        if (!cancelled) {
          setInfo({ key, lines: d.lines });
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const resolved = useMemo<ResolvedLine[]>(() => {
    if (!info) return [];
    const byId = new Map(info.lines.map((l) => [l.variantId, l]));
    return cart.lines
      .map((l) => {
        const i = byId.get(l.variantId);
        if (!i) return null;
        let problem: string | null = null;
        if (!i.available) problem = i.phase === "upcoming" ? "PO belum dibuka" : "Sudah tidak bisa dipesan";
        else if (i.left !== null && i.left < l.qty) problem = i.left === 0 ? "Kuota habis" : `Sisa kuota ${i.left}`;
        else if (i.limitPerCustomer && l.qty > i.limitPerCustomer) problem = `Maks. ${i.limitPerCustomer} per pembeli`;
        return { ...i, qty: l.qty, problem };
      })
      .filter((x): x is ResolvedLine => x !== null)
      .filter((x) => !batchFilter || x.batchId === batchFilter);
  }, [info, cart.lines, batchFilter]);

  const missing = info ? cart.lines.filter((l) => !info.lines.some((i) => i.variantId === l.variantId)) : [];
  const loading = !!key && (!info || info.key !== key) && !failed;
  return { cart, lines: resolved, missing, loading: loading && !info, refreshing: loading, failed, empty: !key };
}
