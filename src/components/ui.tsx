import type { ReactNode } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/status";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const TONE_CLASS = {
  wait: "bg-sand-300 text-ink-900",
  info: "bg-khaki-300 text-ink-900",
  good: "bg-[#cfe0a8] text-[#3f5420]",
  muted: "bg-cream-200 text-ink-500",
  bad: "bg-[#f6c4b3] text-berry-600",
} as const;

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cx("chip", TONE_CLASS[STATUS_TONE[status]], className)}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ProductImage({
  src,
  alt,
  className,
  sizes = "(max-width: 640px) 50vw, 300px",
  priority,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!src) {
    return (
      <div className={cx("grid place-items-center bg-peach-200 text-ink-300", className)} role="img" aria-label={`${alt} (belum ada foto)`}>
        <ImageOff className="h-1/3 max-h-16 w-1/3 max-w-16" strokeWidth={1.6} />
      </div>
    );
  }
  return (
    <div className={cx("relative overflow-hidden", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized
        className="object-cover"
      />
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="card overflow-hidden text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/illustrations/cat-wave.svg" alt="" className="mx-auto w-full max-w-sm" />
      <div className="px-6 pb-8 -mt-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        {children ? <div className="mt-2 text-ink-500">{children}</div> : null}
        {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
      </div>
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "warn" | "bad" | "good";
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    info: "bg-khaki-200 border-khaki-300",
    warn: "bg-peach-200 border-sand-300",
    bad: "bg-[#fbd9cc] border-[#efb39c] text-berry-600",
    good: "bg-[#e3edc8] border-[#c6d79c] text-[#3f5420]",
  }[tone];
  return (
    <div className={cx("rounded-2xl border-2 px-4 py-3 text-sm font-semibold", styles, className)}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-semibold">{children}</h2>
      {aside}
    </div>
  );
}

export function Doodle({ name, className }: { name: "cloud" | "sparkle" | "flower"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/illustrations/doodle-${name}.svg`} alt="" aria-hidden className={cx("pointer-events-none select-none", className)} />;
}
