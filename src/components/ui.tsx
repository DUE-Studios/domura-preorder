import type { ReactNode } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/status";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

// Sunrise status tokens: warning / info / success / neutral / danger (soft fill + strong text).
const TONE_CLASS = {
  wait: "bg-[#f6e6c8] text-[#875a12]",
  info: "bg-[#dce9ed] text-[#356577]",
  good: "bg-[#e3ecdc] text-[#3f6a39]",
  muted: "bg-[#f2e3d3] text-ink-700",
  bad: "bg-[#f7dad4] text-berry-600",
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
      <img src="/domu/sleepy.svg" alt="" className="mx-auto mt-8 w-28" />
      <div className="px-6 pb-8 pt-4">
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
    info: "bg-[#dce9ed] border-transparent text-[#356577]",
    warn: "bg-[#f6e6c8] border-transparent text-[#875a12]",
    bad: "bg-[#f7dad4] border-transparent text-berry-600",
    good: "bg-[#e3ecdc] border-transparent text-[#3f6a39]",
  }[tone];
  return (
    <div className={cx("rounded-2xl border px-4 py-3 text-sm font-medium", styles, className)}>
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

type Pose = "waving" | "idle" | "cheering" | "thinking" | "sleepy" | "camera" | "proud" | "serious" | "cleaning-brush";

/** Domu the quokka, from the DUE Studio Sunrise illustration set. */
export function Domu({ pose = "idle", className, alt = "" }: { pose?: Pose; className?: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/domu/${pose}.svg`} alt={alt} aria-hidden={alt ? undefined : true} className={cx("pointer-events-none select-none", className)} />;
}

/** Domu with a speech bubble, as on the app's home header. */
export function DomuSays({ pose = "waving", children, className }: { pose?: Pose; children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-end gap-1", className)}>
      <Domu pose={pose} className="w-24 flex-none sm:w-28" />
      <p className="bubble mb-10 max-w-64 text-[0.95rem] text-ink-900">{children}</p>
    </div>
  );
}
