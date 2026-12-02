import type { Batch } from "@/db/schema";

export type BatchPhase = "draft" | "upcoming" | "open" | "closed" | "done";

export function batchPhase(b: Pick<Batch, "status" | "openAt" | "closeAt">, now = new Date()): BatchPhase {
  if (b.status === "draft") return "draft";
  if (b.status === "done") return "done";
  if (now < b.openAt) return "upcoming";
  if (now < b.closeAt) return "open";
  return "closed";
}

export const PHASE_LABEL: Record<BatchPhase, string> = {
  draft: "Draft",
  upcoming: "Segera dibuka",
  open: "Buka",
  closed: "Tutup",
  done: "Selesai",
};
