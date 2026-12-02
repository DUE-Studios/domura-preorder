"use client";

import { useActionState } from "react";
import { linkGuestOrder } from "@/actions/account";
import { Field, SubmitButton } from "@/components/form-bits";
import { Notice } from "@/components/ui";

export function LinkOrderForm() {
  const [state, action] = useActionState(linkGuestOrder, undefined);
  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field name="code" label="Kode pesanan" placeholder="PO-2612-ABCDE" defaultValue={state?.values?.code} className="[&_input]:uppercase" />
      <Field name="phone" label="Nomor WA" inputMode="tel" placeholder="0812xxxxxxxx" defaultValue={state?.values?.phone} />
      <SubmitButton className="btn btn-cream">Tautkan</SubmitButton>
      {state?.error ? <Notice tone="bad" className="sm:col-span-3">{state.error}</Notice> : null}
      {state?.ok ? <Notice tone="good" className="sm:col-span-3">{state.ok}</Notice> : null}
    </form>
  );
}
