"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelByBuyer } from "@/actions/order";
import { Notice } from "@/components/ui";

export function CancelOrder({ code, token }: { code: string; token: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="px-1 text-sm">
      {!confirming ? (
        <button type="button" className="font-bold text-ink-500 underline underline-offset-4 hover:text-berry-600" onClick={() => setConfirming(true)}>
          Batalkan pesanan
        </button>
      ) : (
        <div className="rounded-2xl border-2 border-[#efb39c] bg-[#fbe5db] p-4">
          <p className="font-bold">Batalkan pesanan ini? Kuota akan dilepas untuk pembeli lain.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)} disabled={pending}>
              Tidak jadi
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await cancelByBuyer(code, token);
                  if (!res.ok) setError(res.error);
                  else router.refresh();
                })
              }
            >
              Ya, batalkan
            </button>
          </div>
          {error ? <Notice tone="bad" className="mt-3">{error}</Notice> : null}
        </div>
      )}
    </div>
  );
}
