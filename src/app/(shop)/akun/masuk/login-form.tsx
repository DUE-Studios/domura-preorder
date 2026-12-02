"use client";

import { useActionState } from "react";
import { login } from "@/actions/account";
import { Field, SubmitButton } from "@/components/form-bits";
import { Notice } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="card mt-6 space-y-4 p-5 sm:p-6">
      <input type="hidden" name="next" value={next} />
      <Field name="email" label="Email" type="email" autoComplete="email" inputMode="email" defaultValue={state?.values?.email} required />
      <Field name="password" label="Password" type="password" autoComplete="current-password" required />
      {state?.error ? <Notice tone="bad">{state.error}</Notice> : null}
      <SubmitButton pendingText="Memeriksa…">Masuk</SubmitButton>
    </form>
  );
}
