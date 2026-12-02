"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { recordWaClick } from "@/actions/order";
import { CopyButton } from "@/components/client-ui";
import { Notice, cx } from "@/components/ui";

type Bank = { id: number; bankName: string; accountNumber: string; accountHolder: string };

export function PaymentPanel({
  code,
  token,
  status,
  banks,
  initialBankId,
  waLinks,
}: {
  code: string;
  token: string;
  status: OrderStatus;
  banks: Bank[];
  initialBankId: number | null;
  waLinks: Record<string, string>;
}) {
  const router = useRouter();
  const [bankId, setBankId] = useState<number | null>(
    banks.find((b) => b.id === initialBankId)?.id ?? banks[0]?.id ?? null,
  );
  const [, startTransition] = useTransition();
  const href = waLinks[String(bankId ?? 0)];

  return (
    <div className="space-y-5 px-5 py-5 sm:px-7">
      <div>
        <p className="font-display text-lg font-semibold">1. Transfer ke salah satu rekening</p>
        {banks.length === 0 ? (
          <Notice tone="warn" className="mt-2">Rekening belum diatur admin. Hubungi admin sebelum transfer.</Notice>
        ) : (
          <div className="mt-3 grid gap-2.5" role="radiogroup" aria-label="Rekening tujuan">
            {banks.map((b) => (
              <div
                key={b.id}
                className={cx(
                  "flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3.5 transition",
                  bankId === b.id ? "border-ink-900 bg-cream-200" : "border-line bg-cream-50",
                )}
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="bank"
                    className="h-5 w-5 accent-[#e58b3a]"
                    checked={bankId === b.id}
                    onChange={() => setBankId(b.id)}
                  />
                  <span className="min-w-0">
                    <span className="block font-display font-semibold">{b.bankName}</span>
                    <span className="block font-display text-lg font-semibold tabular-nums tracking-wide">{b.accountNumber}</span>
                    <span className="block text-sm font-semibold text-ink-500">a.n. {b.accountHolder}</span>
                  </span>
                </label>
                <CopyButton value={b.accountNumber.replace(/\s/g, "")} label="Salin" />
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="font-display text-lg font-semibold">2. Screenshot bukti transfer</p>
        <p className="text-sm font-semibold text-ink-500">Pastikan nominal dan tanggal terlihat jelas.</p>
      </div>

      <div>
        <p className="font-display text-lg font-semibold">3. Kirim bukti ke WhatsApp admin</p>
        <p className="text-sm font-semibold text-ink-500">
          Pesan berisi detail pesananmu sudah kami siapkan. Tinggal lampirkan foto bukti transfer lalu kirim.
        </p>
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="btn btn-wa mt-3 w-full"
          onClick={() => {
            startTransition(async () => {
              await recordWaClick(code, token, bankId);
              router.refresh();
            });
          }}
        >
          <MessageCircle size={20} strokeWidth={2.4} />
          {status === "awaiting_verification" ? "Kirim ulang bukti via WhatsApp" : "Kirim bukti bayar via WhatsApp"}
        </a>
        <p className="mt-2 text-center text-xs font-bold text-ink-500">
          Foto bukti tidak bisa terlampir otomatis — jangan lupa lampirkan di chat.
        </p>
      </div>
    </div>
  );
}
