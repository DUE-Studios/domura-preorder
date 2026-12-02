"use client";

import { changeOwnPassword } from "@/actions/admin-staff";
import { useFormAction } from "@/components/use-form-action";
import { PendingButton } from "@/components/pending-button";
import { Notice } from "@/components/ui";

export function PasswordForm() {
  const { state, onSubmit, pending } = useFormAction(changeOwnPassword);
  return (
    <form onSubmit={onSubmit} className="card mt-6 space-y-4 p-6">
      <div><label className="field-label" htmlFor="current">Password lama</label><input id="current" name="current" type="password" className="field" autoComplete="current-password" required /></div>
      <div><label className="field-label" htmlFor="next">Password baru</label><input id="next" name="next" type="password" className="field" autoComplete="new-password" minLength={8} required /></div>
      {state?.error ? <Notice tone="bad">{state.error}</Notice> : null}
      {state?.ok ? <Notice tone="good">{state.ok}</Notice> : null}
      <PendingButton pending={pending}>Simpan</PendingButton>
    </form>
  );
}
