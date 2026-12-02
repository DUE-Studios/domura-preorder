export type StoreSettings = {
  storeName: string;
  tagline: string;
  waAdmin: string;
  paymentHours: number;
  uniqueMin: number;
  uniqueMax: number;
  originCity: string;
  instagram: string;
  poTerms: string;
  waTemplate: string;
  remindTemplate: string;
  paidTemplate: string;
  shippedTemplate: string;
};

export const PLACEHOLDER_WA = "6281200000000";

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Domura",
  tagline: "Barang pilihan, dipesan bareng-bareng, dikirim sesuai jadwal batch.",
  waAdmin: PLACEHOLDER_WA,
  paymentHours: 24,
  uniqueMin: 1,
  uniqueMax: 999,
  originCity: "Jakarta",
  instagram: "",
  poTerms:
    "Barang pre-order diproduksi/dipesan setelah batch ditutup, jadi estimasi kirim bisa mundur beberapa hari. Pesanan yang sudah lunas tidak bisa dibatalkan sepihak oleh pembeli. Transfer harus tepat sampai 3 digit terakhir agar pesanan bisa dicocokkan.",
  waTemplate: [
    "Halo Admin {toko}, saya mau konfirmasi pembayaran PO.",
    "",
    "*Kode Pesanan:* {kode}",
    "*Batch:* {batch}",
    "*Nama:* {nama}",
    "*No. WA:* {wa}",
    "",
    "*Pesanan:*",
    "{daftar_item}",
    "",
    "Subtotal: {subtotal}",
    "Ongkir ({kurir}): {ongkir}",
    "Kode unik: {kode_unik}",
    "*TOTAL DIBAYAR: {total}*",
    "",
    "Transfer ke: {rekening}",
    "Kirim ke: {penerima}, {kecamatan}, {kota}",
    "{catatan}",
    "Detail pesanan: {link}",
    "",
    "Bukti transfer saya lampirkan di chat ini.",
  ].join("\n"),
  remindTemplate: [
    "Halo {nama}, pesanan *{kode}* di {toko} belum kami terima pembayarannya.",
    "",
    "Total: *{total}* (transfer tepat sampai 3 digit terakhir)",
    "Batas bayar: {batas}",
    "",
    "Rincian & rekening: {link}",
  ].join("\n"),
  paidTemplate: [
    "Halo {nama}, pembayaran pesanan *{kode}* sebesar {total} sudah kami terima. Terima kasih!",
    "",
    "Pesanan masuk batch {batch}, estimasi dikirim {estimasi}.",
    "Pantau status: {link}",
  ].join("\n"),
  shippedTemplate: [
    "Halo {nama}, pesanan *{kode}* sudah dikirim.",
    "",
    "Kurir: {kurir_kirim}",
    "No. resi: *{resi}*",
    "",
    "Pantau status: {link}",
  ].join("\n"),
};
