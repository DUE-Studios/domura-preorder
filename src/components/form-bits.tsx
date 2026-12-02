"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cx } from "./ui";

export function SubmitButton({
  children,
  pendingText,
  className = "btn btn-primary w-full",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? <Loader2 size={18} className="animate-spin" /> : null}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function Field({
  name,
  label,
  error,
  hint,
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; error?: string; hint?: string }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className={cx("field")}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${name}-err` : undefined}
        {...rest}
      />
      {error ? (
        <p id={`${name}-err`} className="mt-1 text-sm font-bold text-berry-600">
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}
