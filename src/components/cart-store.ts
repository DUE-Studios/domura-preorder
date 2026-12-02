"use client";

import { useSyncExternalStore } from "react";

export type CartLine = { variantId: number; qty: number };

const KEY = "domura-cart-v1";
const EMPTY: CartLine[] = [];
let cache: { raw: string | null; value: CartLine[] } = { raw: null, value: EMPTY };
const listeners = new Set<() => void>();

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.value;
  let value: CartLine[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      value = parsed
        .filter((l) => Number.isInteger(l?.variantId) && Number.isInteger(l?.qty) && l.qty > 0)
        .map((l) => ({ variantId: l.variantId, qty: Math.min(99, l.qty) }));
    }
  } catch {
    value = EMPTY;
  }
  cache = { raw, value };
  return value;
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* storage full or blocked: keep going in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    add(variantId: number, qty: number) {
      const cur = read();
      const found = cur.find((l) => l.variantId === variantId);
      write(
        found
          ? cur.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
          : [...cur, { variantId, qty }],
      );
    },
    setQty(variantId: number, qty: number) {
      const cur = read();
      write(
        qty <= 0
          ? cur.filter((l) => l.variantId !== variantId)
          : cur.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(99, qty) } : l)),
      );
    },
    remove(variantId: number) {
      write(read().filter((l) => l.variantId !== variantId));
    },
    clear() {
      write([]);
    },
  };
}
