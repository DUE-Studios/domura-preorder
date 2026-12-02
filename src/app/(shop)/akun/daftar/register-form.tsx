"use client";

import { useActionState } from "react";
import { register } from "@/actions/account";
import { Field, SubmitButton } from "@/components/form-bits";
import { Notice } from "@/components/ui";

export function RegisterForm({
  next,
  prefill,
  linkCode,
  linkToken,
}: {
  next: string;
  prefill: { name: string; phone: string; email: string } | null;
  linkCode: string;
  linkToken: string;
}) {
  const [state, action] = useActionState(register, undefined);
  const f = state?.fields ?? {};
  const v = state?.values;
  return (
    <form action={action} className="card mt-6 space-y-4 p-5 sm:p-6">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="linkCode" value={linkCode} />
      <input type="hidden" name="linkToken" value={linkToken} />
      <Field name="name" label="Nama lengkap" autoComplete="name" defaultValue={v?.name ?? prefill?.name} error={f.name} required />
      <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" defaultValue={v?.email ?? prefill?.email} error={f.email} required />
      <Field name="phone" label="Nomor WhatsApp" inputMode="tel" autoComplete="tel" placeholder="0812xxxxxxxx" defaultValue={v?.phone ?? prefill?.phone} error={f.phone} required />
      <Field name="password" label="Password" type="password" autoComplete="new-password" hint="Minimal 8 karakter." error={f.password} required />
      {state?.error ? <Notice tone="bad">{state.error}</Notice> : null}
      <SubmitButton pendingText="Membuat akun…">Buat akun</SubmitButton>
    </form>
  );
}
