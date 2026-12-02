"use client";

import { setupOwner } from "@/actions/admin-auth";
import { useFormAction } from "@/components/use-form-action";
import { PendingButton } from "@/components/pending-button";
import { Notice } from "@/components/ui";

export function SetupForm() {
  const { state, onSubmit, pending } = useFormAction(setupOwner);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      <div><label className="field-label" htmlFor="name">Nama</label><input id="name" name="name" className="field" autoComplete="name" required /></div>
      <div><label className="field-label" htmlFor="email">Email login</label><input id="email" name="email" type="email" className="field" autoComplete="username" required /></div>
      <div><label className="field-label" htmlFor="password">Password</label><input id="password" name="password" type="password" className="field" autoComplete="new-password" minLength={10} required /><p className="hint">Minimal 10 karakter.</p></div>
      <div><label className="field-label" htmlFor="confirm">Ulangi password</label><input id="confirm" name="confirm" type="password" className="field" autoComplete="new-password" required /></div>
      {state?.error ? <Notice tone="bad">{state.error}</Notice> : null}
      <PendingButton pending={pending} className="btn btn-primary w-full" pendingText="Membuat akun…">Buat akun Owner</PendingButton>
    </form>
  );
}
