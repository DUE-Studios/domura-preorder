const TZ = "Asia/Jakarta";

export function rupiah(n: number) {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

/** Nominal tanpa pemisah ribuan, untuk disalin ke aplikasi bank. */
export function plainNumber(n: number) {
  return String(Math.round(n));
}

export function formatDate(d: Date | string, opts: Intl.DateTimeFormatOptions = {}) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  }).format(date);
}

export function formatShortDate(d: Date | string) {
  return formatDate(d, { day: "numeric", month: "short", year: undefined });
}

export function formatDateTime(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: TZ,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " WIB"
  );
}

/** Parts of a date in WIB, used by the calendar card. */
export function wibParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Normalises Indonesian phone numbers to 62xxxxxxxxxx. Returns null when invalid. */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  if (!digits.startsWith("628")) return null;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function displayPhone(p: string) {
  if (p.startsWith("62")) return "0" + p.slice(2);
  return p;
}

export function maskPhone(p: string) {
  const d = displayPhone(p);
  return d.slice(0, 4) + "•".repeat(Math.max(0, d.length - 7)) + d.slice(-3);
}

export function weightLabel(grams: number) {
  if (grams < 1000) return `${grams} g`;
  return `${(grams / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} kg`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Date → value for <input type="datetime-local"> in WIB. */
export function toWibInput(d: Date) {
  const w = new Date(d.getTime() + 7 * 3600_000);
  return w.toISOString().slice(0, 16);
}

/** Value from <input type="datetime-local"> or <input type="date"> (WIB) → Date. */
export function fromWibInput(v: string): Date | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) v += "T00:00";
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}
