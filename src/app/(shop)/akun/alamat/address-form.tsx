"use client";

import { useActionState } from "react";
import { addAddress } from "@/actions/account";
import { Field, SubmitButton } from "@/components/form-bits";
import { Notice } from "@/components/ui";

export function AddressForm({ provinces }: { provinces: string[] }) {
  const [state, action] = useActionState(addAddress, undefined);
  const f = state?.fields ?? {};
  const v = state?.values;
  return (
    <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
      <Field name="label" label="Label" placeholder="Rumah, Kantor, Kos" defaultValue={v?.label ?? "Rumah"} />
      <Field name="recipientName" label="Nama penerima" defaultValue={v?.recipientName} error={f.recipientName} />
      <Field name="recipientPhone" label="No. HP penerima" inputMode="tel" defaultValue={v?.recipientPhone} error={f.recipientPhone} />
      <div>
        <label htmlFor="province" className="field-label">Provinsi</label>
        <select id="province" name="province" className="field" defaultValue={v?.province ?? ""}>
          <option value="">Pilih provinsi</option>
          {provinces.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        {f.province ? <p className="mt-1 text-sm font-bold text-berry-600">{f.province}</p> : null}
      </div>
      <Field name="city" label="Kota / kabupaten" defaultValue={v?.city} error={f.city} />
      <Field name="district" label="Kecamatan" defaultValue={v?.district} error={f.district} />
      <Field name="postalCode" label="Kode pos" inputMode="numeric" maxLength={5} defaultValue={v?.postalCode} error={f.postalCode} />
      <div className="sm:col-span-2">
        <label htmlFor="detail" className="field-label">Alamat lengkap</label>
        <textarea id="detail" name="detail" className="field" rows={3} defaultValue={v?.detail} placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, patokan" />
        {f.detail ? <p className="mt-1 text-sm font-bold text-berry-600">{f.detail}</p> : null}
      </div>
      {state?.error ? <Notice tone="bad" className="sm:col-span-2">{state.error}</Notice> : null}
      {state?.ok ? <Notice tone="good" className="sm:col-span-2">{state.ok}</Notice> : null}
      <div className="sm:col-span-2">
        <SubmitButton className="btn btn-primary">Simpan alamat</SubmitButton>
      </div>
    </form>
  );
}
