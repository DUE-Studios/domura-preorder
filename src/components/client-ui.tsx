"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Copy } from "lucide-react";
import { cx } from "./ui";

export function CopyButton({
  value,
  label = "Salin",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = value;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setCopied(true);
      }}
      className={cx("btn btn-cream btn-sm", className)}
      aria-live="polite"
    >
      {copied ? <Check size={16} strokeWidth={2.6} /> : <Copy size={16} strokeWidth={2.4} />}
      {copied ? "Tersalin" : label}
    </button>
  );
}

function subscribeClock(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}
const getNow = () => Math.floor(Date.now() / 1000);
const getServerNow = () => 0;

/** Seconds-precision clock that is safe to render (0 during SSR). */
export function useNow() {
  return useSyncExternalStore(subscribeClock, getNow, getServerNow);
}

export function Countdown({
  to,
  variant = "chips",
  expiredText = "Waktu habis",
}: {
  to: string;
  variant?: "chips" | "inline";
  expiredText?: string;
}) {
  const now = useNow();
  const target = Math.floor(new Date(to).getTime() / 1000);
  if (now === 0) {
    return variant === "chips" ? <div className="h-[3.4rem]" aria-hidden /> : <span>&nbsp;</span>;
  }
  const left = Math.max(0, target - now);
  if (left === 0) return <span className="font-bold">{expiredText}</span>;
  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  if (variant === "inline") {
    return (
      <span className="tabular-nums font-bold">
        {d > 0 ? `${d} hari ` : ""}
        {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
      </span>
    );
  }
  const units = [
    { v: d, l: "hari" },
    { v: h, l: "jam" },
    { v: m, l: "menit" },
    { v: s, l: "detik" },
  ];
  return (
    <div className="flex gap-2" role="timer" aria-label={`Sisa ${d} hari ${h} jam ${m} menit`}>
      {units.map((u, i) => (
        <div
          key={u.l}
          className={cx(
            "flex w-14 flex-col items-center rounded-xl py-1.5 leading-tight",
            i === 0 ? "bg-orange-500 text-cream-50" : "bg-khaki-300 text-ink-900",
          )}
        >
          <span className="font-display text-lg font-semibold tabular-nums">{String(u.v).padStart(2, "0")}</span>
          <span className="text-[0.68rem] font-bold opacity-80">{u.l}</span>
        </div>
      ))}
    </div>
  );
}

export function QtyStepper({
  value,
  onChange,
  max = 99,
  size = "md",
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  size?: "sm" | "md";
}) {
  const btn = size === "sm" ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="inline-flex items-center rounded-full border-2 border-ink-900 bg-cream-50">
      <button
        type="button"
        className={cx(btn, "grid place-items-center rounded-full text-xl font-bold hover:bg-cream-200 disabled:opacity-40")}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Kurangi"
      >
        −
      </button>
      <span className={cx("min-w-8 text-center font-display font-semibold tabular-nums", size === "sm" ? "text-sm" : "text-lg")}>
        {value}
      </span>
      <button
        type="button"
        className={cx(btn, "grid place-items-center rounded-full text-xl font-bold hover:bg-cream-200 disabled:opacity-40")}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Tambah"
      >
        +
      </button>
    </div>
  );
}
