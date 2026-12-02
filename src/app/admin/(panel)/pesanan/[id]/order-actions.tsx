"use client";

import { useState } from "react";
import type { OrderStatus } from "@/db/schema";
import { adminUpdateOrder } from "@/actions/admin-orders";
import { PendingButton } from "@/components/pending-button";
import { useFormAction } from "@/components/use-form-action";
import { Notice, cx } from "@/components/ui";

type Allowed = { paid: boolean; invalid: boolean; processing: boolean; shipped: boolean; completed: boolean; cancelled: boolean };
type Mode = "paid" | "invalid" | "processing" | "shipped" | "completed" | "cancelled" | null;

export function OrderActions({
  id,
  status,
  allowed,
  banks,
  defaultBank,
  defaultCourier,
}: {
  id: number;
  status: OrderStatus;
  allowed: Allowed;
  banks: string[];
  defaultBank: string;
  defaultCourier: string;
}) {
  const { state, onSubmit, pending } = useFormAction(adminUpdateOrder);
  const [mode, setMode] = useState<Mode>(null);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setMode(null);
  }
  const buttons: { m: Exclude<Mode, null>; label: string; cls: string }[] = [
    { m: "paid", label: status === "expired" ? "Aktifkan & tandai lunas" : "Tandai lunas", cls: "btn-primary" },
    { m: "invalid", label: "Bukti tidak valid", cls: "btn-cream" },
    { m: "processing", label: "Proses", cls: "btn-primary" },
    { m: "shipped", label: "Input resi", cls: "btn-primary" },
    { m: "completed", label: "Selesai", cls: "btn-primary" },
    { m: "cancelled", label: "Batalkan", cls: "btn-danger" },
  ];
  const visible = buttons.filter((b) => allowed[b.m]);
  const toStatus: Record<Exclude<Mode, null>, OrderStatus> = {
    paid: "paid",
    invalid: "pending_payment",
    processing: "processing",
    shipped: "shipped",
    completed: "completed",
    cancelled: "cancelled",
  };

  if (visible.length === 0) {
    return <p className="mt-4 text-sm font-semibold text-ink-500">Tidak ada aksi lanjutan untuk status ini.</p>;
  }

  return (
    <div className="mt-5 border-t-2 border-line pt-4">
      <div className="flex flex-wrap gap-2">
        {visible.map((b) => (
          <button
            key={b.m}
            type="button"
            className={cx("btn btn-sm", b.cls, mode === b.m && "ring-4 ring-sand-300")}
            onClick={() => setMode(mode === b.m ? null : b.m)}
          >
            {b.label}
          </button>
        ))}
      </div>
      {mode ? (
        <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-2xl border-2 border-line bg-cream-100 p-4" key={mode + status}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="to" value={toStatus[mode]} />
          {mode === "paid" ? (
            <div>
              <label className="field-label" htmlFor="paidToBank">Dana masuk ke rekening</label>
              <select id="paidToBank" name="paidToBank" className="field" defaultValue={defaultBank}>
                <option value="">Tidak dicatat</option>
                {banks.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              <p className="hint">Pastikan nominal di mutasi sama persis dengan total pesanan.</p>
            </div>
          ) : null}
          {mode === "invalid" ? (
            <div>
              <label className="field-label" htmlFor="note">Alasan (untuk catatan)</label>
              <input id="note" name="note" className="field" placeholder="Nominal kurang / transfer belum masuk" />
              <p className="hint">Status kembali ke Menunggu Pembayaran dan batas bayar diperpanjang.</p>
            </div>
          ) : null}
          {mode === "shipped" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="shippingCourier">Kurir</label>
                <input id="shippingCourier" name="shippingCourier" className="field" defaultValue={defaultCourier} placeholder="JNE REG / SiCepat / J&T" required />
              </div>
              <div>
                <label className="field-label" htmlFor="trackingNumber">Nomor resi</label>
                <input id="trackingNumber" name="trackingNumber" className="field" required />
              </div>
            </div>
          ) : null}
          {mode === "cancelled" ? (
            <div>
              <label className="field-label" htmlFor="cancelReason">Alasan pembatalan</label>
              <input id="cancelReason" name="cancelReason" className="field" required placeholder="Wajib diisi" />
              <p className="hint">Kuota dikembalikan. Refund (jika sudah bayar) diproses manual.</p>
            </div>
          ) : null}
          <div className="flex gap-2">
            <PendingButton pending={pending} className={cx("btn", mode === "cancelled" ? "btn-danger" : "btn-primary")}>Konfirmasi</PendingButton>
            <button type="button" className="btn btn-ghost" onClick={() => setMode(null)}>Batal</button>
          </div>
        </form>
      ) : null}
      {state?.error ? <Notice tone="bad" className="mt-3">{state.error}</Notice> : null}
      {state?.ok ? <Notice tone="good" className="mt-3">{state.ok}</Notice> : null}
    </div>
  );
}
