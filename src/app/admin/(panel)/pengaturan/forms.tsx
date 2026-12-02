"use client";

import { saveBank, saveRates, saveStoreSettings } from "@/actions/admin-settings";
import { useFormAction } from "@/components/use-form-action";
import { PendingButton } from "@/components/pending-button";
import { Notice } from "@/components/ui";
import type { StoreSettings } from "@/lib/settings-defaults";

function Status({ state }: { state: { error?: string; ok?: string } | undefined }) {
  if (state?.error) return <p className="text-sm font-bold text-berry-600">{state.error}</p>;
  if (state?.ok) return <p className="text-sm font-bold text-leaf-600">{state.ok}</p>;
  return null;
}

const PLACEHOLDERS = "{toko} {kode} {batch} {nama} {wa} {daftar_item} {subtotal} {kurir} {ongkir} {kode_unik} {total} {rekening} {penerima} {kecamatan} {kota} {catatan} {link} {batas} {estimasi} {resi} {kurir_kirim}";

export function StoreForm({ initial }: { initial: StoreSettings }) {
  const { state, onSubmit, pending } = useFormAction(saveStoreSettings);
  const text = (name: keyof StoreSettings, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="field-label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="field" defaultValue={String(initial[name] ?? "")} {...props} />
    </div>
  );
  const area = (name: keyof StoreSettings, label: string, rows = 6) => (
    <div>
      <label className="field-label" htmlFor={name}>{label}</label>
      <textarea id={name} name={name} className="field font-mono text-sm" rows={rows} defaultValue={String(initial[name] ?? "")} />
    </div>
  );
  return (
    <form onSubmit={onSubmit} id="toko" className="mt-6 scroll-mt-20 space-y-6">
      <section className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <h2 className="text-xl font-semibold sm:col-span-2">Toko</h2>
        {text("storeName", "Nama toko", { required: true })}
        {text("instagram", "Instagram (tanpa @)", { placeholder: "domura.id" })}
        <div className="sm:col-span-2">{text("tagline", "Tagline")}</div>
        {text("originCity", "Kota asal pengiriman")}
        <div className="sm:col-span-2">{area("poTerms", "Syarat PO (ditampilkan saat checkout)", 3)}</div>
      </section>
      <section className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <h2 className="text-xl font-semibold sm:col-span-2">Pembayaran</h2>
        {!initial.waAdmin ? (
          <Notice tone="warn" className="sm:col-span-2">Nomor WhatsApp admin belum diisi — pembeli belum bisa checkout.</Notice>
        ) : null}
        {text("waAdmin", "Nomor WhatsApp admin (tujuan bukti bayar)", { inputMode: "tel", placeholder: "081234567890", required: true })}
        {text("paymentHours", "Batas waktu bayar (jam)", { inputMode: "numeric" })}
        {text("uniqueMin", "Kode unik minimum", { inputMode: "numeric" })}
        {text("uniqueMax", "Kode unik maksimum", { inputMode: "numeric" })}
      </section>
      <section className="card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-xl font-semibold">Template WhatsApp</h2>
          <p className="text-sm font-semibold text-ink-500">Variabel yang tersedia: <span className="font-mono">{PLACEHOLDERS}</span>. Teks di antara *bintang* jadi tebal di WhatsApp.</p>
        </div>
        {area("waTemplate", "Pesan konfirmasi dari pembeli ke admin", 14)}
        <div className="grid gap-4 lg:grid-cols-3">
          {area("remindTemplate", "Admin → pembeli: ingatkan bayar", 8)}
          {area("paidTemplate", "Admin → pembeli: lunas", 8)}
          {area("shippedTemplate", "Admin → pembeli: resi", 8)}
        </div>
      </section>
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink-900 bg-cream-50 p-3 shadow-[0_3px_0_0_#4a2c1a]">
        <PendingButton pending={pending} pendingText="Menyimpan…">Simpan pengaturan</PendingButton>
        <Status state={state} />
      </div>
    </form>
  );
}

type Bank = { id: number; bankName: string; accountNumber: string; accountHolder: string; sortOrder: number };

export function BankForm({ bank }: { bank: Bank | null }) {
  const { state, onSubmit, pending } = useFormAction(saveBank);
  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_1.3fr_1.3fr_0.5fr_auto] sm:items-end">
      <input type="hidden" name="id" value={bank?.id ?? 0} />
      <div>
        <label className="field-label">Bank</label>
        <input name="bankName" className="field" defaultValue={bank?.bankName} placeholder="BCA" required />
      </div>
      <div>
        <label className="field-label">No. rekening</label>
        <input name="accountNumber" className="field tabular-nums" inputMode="numeric" defaultValue={bank?.accountNumber} required />
      </div>
      <div>
        <label className="field-label">Atas nama</label>
        <input name="accountHolder" className="field" defaultValue={bank?.accountHolder} required />
      </div>
      <div>
        <label className="field-label">Urutan</label>
        <input name="sortOrder" className="field" inputMode="numeric" defaultValue={bank?.sortOrder ?? 0} />
      </div>
      <PendingButton pending={pending} className="btn btn-cream btn-sm h-12">{bank ? "Simpan" : "Tambah"}</PendingButton>
      <div className="sm:col-span-5"><Status state={state} /></div>
    </form>
  );
}

export function RatesForm({ rows }: { rows: { province: string; ratePerKg: number; etd: string }[] }) {
  const { state, onSubmit, pending } = useFormAction(saveRates);
  return (
    <form onSubmit={onSubmit} id="ongkir" className="card mt-8 scroll-mt-20 p-5 sm:p-6">
      <h2 className="text-xl font-semibold">Tarif ongkir per provinsi</h2>
      <p className="text-sm font-semibold text-ink-500">
        Ongkir = berat total dibulatkan ke atas per kg (minimal 1 kg) × tarif provinsi tujuan. Angka awal hanya contoh — sesuaikan dengan tarif ekspedisi langgananmu.
      </p>
      <div className="mt-4 grid gap-x-6 gap-y-2 md:grid-cols-2">
        {rows.map((r) => (
          <div key={r.province} className="grid grid-cols-[1fr_7rem_6rem] items-center gap-2 border-b border-line/60 py-1.5">
            <span className="text-sm font-bold">{r.province}</span>
            <input name={`rate:${r.province}`} defaultValue={r.ratePerKg} inputMode="numeric" className="field min-h-10 px-3 py-1.5 text-right text-sm" aria-label={`Tarif per kg ${r.province}`} />
            <input name={`etd:${r.province}`} defaultValue={r.etd} className="field min-h-10 px-3 py-1.5 text-sm" aria-label={`Estimasi ${r.province}`} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <PendingButton pending={pending} pendingText="Menyimpan…">Simpan tarif</PendingButton>
        <Status state={state} />
      </div>
    </form>
  );
}
