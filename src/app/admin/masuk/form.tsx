"use client";

import { useActionState } from "react";
import { adminLogin } from "@/actions/admin-auth";
import { Field, SubmitButton } from "@/components/form-bits";
import { Notice } from "@/components/ui";

export function AdminLoginForm() {
  const [state, action] = useActionState(adminLogin, undefined);
  return (
    <form action={action} className="card space-y-4 p-6">
      <Field name="email" label="Email" type="email" autoComplete="username" defaultValue={state?.email} required />
      <Field name="password" label="Password" type="password" autoComplete="current-password" required />
      {state?.error ? <Notice tone="bad">{state.error}</Notice> : null}
      <SubmitButton pendingText="Memeriksa…">Masuk</SubmitButton>
    </form>
  );
}
