"use client";

import { Loader2 } from "lucide-react";

export function PendingButton({ pending, children, className = "btn btn-primary", pendingText }: { pending: boolean; children: React.ReactNode; className?: string; pendingText?: string }) {
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? <Loader2 size={18} className="animate-spin" /> : null}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
