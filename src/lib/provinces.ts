export const PROVINCES = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Sumatera Selatan",
  "Kepulauan Bangka Belitung",
  "Bengkulu",
  "Lampung",
  "DKI Jakarta",
  "Jawa Barat",
  "Banten",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
  "Papua Barat Daya",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Selatan",
] as const;

/** Starting rates (per kg) used only to seed a new store. Admin edits them in Pengaturan. */
export function defaultRateFor(province: string): { ratePerKg: number; etd: string } {
  const jawa = ["DKI Jakarta", "Jawa Barat", "Banten"];
  const jawa2 = ["Jawa Tengah", "DI Yogyakarta", "Jawa Timur"];
  const near = ["Bali", "Lampung", "Sumatera Selatan", "Kepulauan Bangka Belitung", "Bengkulu", "Jambi"];
  const sumatra = ["Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau"];
  const kal = ["Kalimantan Barat", "Kalimantan Tengah", "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara"];
  if (jawa.includes(province)) return { ratePerKg: 10000, etd: "1-2 hari" };
  if (jawa2.includes(province)) return { ratePerKg: 15000, etd: "2-3 hari" };
  if (near.includes(province)) return { ratePerKg: 22000, etd: "2-4 hari" };
  if (sumatra.includes(province)) return { ratePerKg: 28000, etd: "3-5 hari" };
  if (kal.includes(province)) return { ratePerKg: 34000, etd: "3-5 hari" };
  if (province.startsWith("Sulawesi") || province === "Gorontalo" || province.startsWith("Nusa Tenggara"))
    return { ratePerKg: 38000, etd: "3-6 hari" };
  if (province.startsWith("Maluku")) return { ratePerKg: 48000, etd: "4-7 hari" };
  return { ratePerKg: 65000, etd: "5-10 hari" };
}
