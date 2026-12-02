"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import type { BatchPhase } from "@/lib/batches";
import { rupiah, weightLabel } from "@/lib/format";
import { useCart } from "@/components/cart-store";
import { QtyStepper } from "@/components/client-ui";
import { cx } from "@/components/ui";

type V = { id: number; name: string; price: number; weightGrams: number; left: number | null };

export function BuyBox({ variants, phase, limit }: { variants: V[]; phase: BatchPhase; limit: number | null }) {
  const firstAvailable = variants.find((v) => v.left !== 0) ?? variants[0];
  const [selected, setSelected] = useState<number | undefined>(firstAvailable?.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const cart = useCart();
  const v = variants.find((x) => x.id === selected);
  const inCart = v ? (cart.lines.find((l) => l.variantId === v.id)?.qty ?? 0) : 0;
  const caps = [99, v?.left ?? 99, limit ?? 99].map((n) => n - inCart);
  const max = Math.max(0, Math.min(...caps));
  const canBuy = phase === "open" && !!v && v.left !== 0 && max > 0;
  const showVariants = variants.length > 1 || (variants[0] && variants[0].name !== "Standar");

  let blocked = "";
  if (phase === "upcoming") blocked = "PO belum dibuka";
  else if (phase !== "open") blocked = "PO sudah ditutup";
  else if (!v || v.left === 0) blocked = "Kuota habis";
  else if (max <= 0) blocked = "Sudah maksimal di keranjang";

  return (
    <div className="mt-6">
      <p className="font-display text-[1.7rem] font-semibold text-rust-600">{v ? rupiah(v.price) : "-"}</p>
      {showVariants ? (
        <fieldset className="mt-4">
          <legend className="field-label">Pilih varian</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((x) => (
              <button
                key={x.id}
                type="button"
                disabled={x.left === 0}
                onClick={() => {
                  setSelected(x.id);
                  setQty(1);
                  setAdded(false);
                }}
                aria-pressed={x.id === selected}
                className={cx(
                  "min-h-11 rounded-xl border-2 px-4 font-display font-semibold transition disabled:cursor-not-allowed disabled:line-through disabled:opacity-50",
                  x.id === selected ? "border-ink-900 bg-orange-400" : "border-line bg-cream-50 hover:border-ink-300",
                )}
              >
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-ink-500">
        {v ? <span>Berat {weightLabel(v.weightGrams)}</span> : null}
        {v && v.left !== null ? (
          <span className={v.left <= 10 ? "text-rust-600" : undefined}>Sisa kuota {v.left}</span>
        ) : null}
        {limit ? <span>Maks. {limit} per pembeli</span> : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-ink-900 bg-cream-50/95 p-3 backdrop-blur md:static md:mt-6 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          {canBuy ? <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, Math.min(max, n)))} max={max} /> : null}
          <button
            type="button"
            className="btn btn-primary flex-1 md:flex-none md:px-8"
            disabled={!canBuy}
            onClick={() => {
              if (!v) return;
              cart.add(v.id, qty);
              setAdded(true);
              setQty(1);
            }}
          >
            {canBuy ? (added ? <><Check size={18} strokeWidth={3} /> Ditambahkan</> : "Tambah ke keranjang") : blocked}
          </button>
        </div>
        {added ? (
          <div className="mx-auto mt-2 flex max-w-6xl items-center justify-between rounded-xl bg-khaki-200 px-3 py-2 text-sm font-bold md:mt-3">
            <span>{cart.count} barang di keranjang</span>
            <Link href="/keranjang" className="underline underline-offset-4">
              Lihat keranjang
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
