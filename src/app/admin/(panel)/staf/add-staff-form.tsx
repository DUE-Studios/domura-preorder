"use client";

import { addStaff } from "@/actions/admin-staff";
import { useFormAction } from "@/components/use-form-action";
import { PendingButton } from "@/components/pending-button";
import { Notice } from "@/components/ui";

export function AddStaffForm() {
  const { state, onSubmit, pending } = useFormAction(addStaff);
  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <div><label className="field-label" htmlFor="name">Nama</label><input id="name" name="name" className="field" required /></div>
      <div><label className="field-label" htmlFor="email">Email</label><input id="email" name="email" type="email" className="field" required /></div>
      <div><label className="field-label" htmlFor="password">Password awal</label><input id="password" name="password" type="text" className="field" minLength={8} required /></div>
      <div>
        <label className="field-label" htmlFor="role">Peran</label>
        <select id="role" name="role" className="field" defaultValue="staff">
          <option value="staff">Staf</option>
          <option value="owner">Owner</option>
        </select>
      </div>
      {state?.error ? <Notice tone="bad" className="sm:col-span-2">{state.error}</Notice> : null}
      {state?.ok ? <Notice tone="good" className="sm:col-span-2">{state.ok}</Notice> : null}
      <div className="sm:col-span-2"><PendingButton pending={pending}>Tambah</PendingButton></div>
    </form>
  );
}
