"use client";

import { saveBatch } from "@/actions/admin-batches";
import { PendingButton } from "@/components/pending-button";
import { useFormAction } from "@/components/use-form-action";
import { Notice } from "@/components/ui";

type Defaults = {
  id: number;
  name: string;
  description: string;
  status: "draft" | "active" | "done";
  openAt: string;
  closeAt: string;
  shipEstimate: string;
};

export function BatchForm({ defaults }: { defaults: Defaults }) {
  const { state, onSubmit, pending } = useFormAction(saveBatch);
  return (
    <form onSubmit={onSubmit} className="card mt-6 grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
      <input type="hidden" name="id" value={defaults.id} />
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="name">Nama batch</label>
        <input id="name" name="name" className="field" defaultValue={defaults.name} placeholder="Contoh: Batch Januari" required />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="description">Deskripsi (opsional)</label>
        <textarea id="description" name="description" className="field" rows={2} defaultValue={defaults.description} />
      </div>
      <div>
        <label className="field-label" htmlFor="openAt">Buka PO (WIB)</label>
        <input id="openAt" name="openAt" type="datetime-local" className="field" defaultValue={defaults.openAt} required />
      </div>
      <div>
        <label className="field-label" htmlFor="closeAt">Tutup PO (WIB)</label>
        <input id="closeAt" name="closeAt" type="datetime-local" className="field" defaultValue={defaults.closeAt} required />
      </div>
      <div>
        <label className="field-label" htmlFor="shipEstimate">Estimasi kirim</label>
        <input id="shipEstimate" name="shipEstimate" type="date" className="field" defaultValue={defaults.shipEstimate} required />
      </div>
      <div>
        <label className="field-label" htmlFor="status">Status</label>
        <select id="status" name="status" className="field" defaultValue={defaults.status}>
          <option value="draft">Draft — belum tampil di toko</option>
          <option value="active">Aktif — buka/tutup otomatis sesuai jadwal</option>
          <option value="done">Selesai — disembunyikan dari toko</option>
        </select>
      </div>
      {state?.error ? <Notice tone="bad" className="sm:col-span-2">{state.error}</Notice> : null}
      {state?.ok ? <Notice tone="good" className="sm:col-span-2">{state.ok}</Notice> : null}
      <div className="sm:col-span-2">
        <PendingButton pending={pending} pendingText="Menyimpan…">{defaults.id ? "Simpan perubahan" : "Buat batch"}</PendingButton>
      </div>
    </form>
  );
}
