# Domura — Pre-order

Website pre-order (PO) berbasis batch untuk Domura: katalog, keranjang, checkout tanpa wajib login, halaman pembayaran transfer bank dengan kode unik, konfirmasi bukti bayar lewat WhatsApp, lacak pesanan, dan dashboard admin.

Dibangun dari PRD *Website Pre-Order Online*.

## Fitur

**Pembeli**
- Katalog per batch PO dengan countdown tutup PO, kalender tutup/estimasi kirim, filter kategori.
- Detail produk: varian, sisa kuota, batas beli per pembeli.
- Keranjang (tersimpan di browser), satu pesanan = satu batch.
- Checkout sebagai tamu (nama, nomor WA, alamat) atau dengan akun (alamat tersimpan).
- Ongkir otomatis: berat dibulatkan per kg × tarif provinsi tujuan (diatur admin).
- Halaman pembayaran: total + kode unik 3 digit, salin nominal, pilihan rekening, batas waktu bayar.
- Tombol **Kirim bukti bayar via WhatsApp** (`wa.me`) dengan detail pesanan terisi otomatis.
- Lacak pesanan dengan kode + nomor WA; akun opsional dengan riwayat dan buku alamat.

**Admin** (`/admin`)
- Ringkasan status, daftar pesanan menunggu verifikasi.
- Pesanan: cari berdasarkan kode/nama/WA/**nominal transfer**, tandai lunas, bukti tidak valid, proses, input resi, selesai, batal; template chat WA ke pembeli; riwayat status; export CSV.
- Batch: jadwal buka/tutup otomatis, tutup sekarang, rekap qty per varian untuk supplier (CSV).
- Produk: foto (Vercel Blob), varian, harga, berat, kuota.
- Pengaturan (Owner): nomor WA admin, rekening, batas bayar, rentang kode unik, template WA, tarif ongkir per provinsi.
- Staf: peran Owner/Staf.

Pesanan yang lewat batas bayar otomatis kedaluwarsa dan kuotanya dilepas (dicek setiap halaman terkait dibuka, plus Vercel Cron harian).

## Stack

Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS 4 · Drizzle ORM + Postgres (Neon) · Vercel Blob.

## Menjalankan lokal

```sh
npm install
cp .env.example .env.local   # isi DATABASE_URL
npm run db:migrate            # buat tabel, kunci sesi, katalog contoh
npm run dev
```

Buka http://localhost:3000. Buka http://localhost:3000/admin untuk membuat akun Owner pertama (halaman setup hanya muncul selama belum ada admin). Toko baru bisa menerima pesanan setelah nomor WA admin dan minimal satu rekening diisi di **Admin → Pengaturan**.

## Deploy (Vercel)

1. Import repo ini ke Vercel, **Production Branch: `main`**.
2. Storage → hubungkan **Neon (Postgres)** dan **Blob** (public) ke project.
3. Deploy ulang. Perintah `build` menjalankan migrasi database lebih dulu (`tsx scripts/migrate.ts && next build`), termasuk membuat kunci sesi acak di database.
4. Buka `/admin` dan langsung buat akun Owner lewat halaman setup.

Env opsional: `AUTH_SECRET` (menggantikan kunci di database), `ADMIN_EMAIL` + `ADMIN_PASSWORD` (membuat Owner otomatis), `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`.

## Branch

- `main` — produksi (dideploy Vercel).
- `dev` — pengembangan; merge ke `main` untuk rilis.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Migrasi DB + build produksi |
| `npm run db:generate` | Buat file migrasi baru setelah mengubah `src/db/schema.ts` |
| `npm run db:migrate` | Terapkan migrasi + seed awal |
| `npm run lint` / `npm run typecheck` | Pemeriksaan kode |

Ilustrasi di `public/illustrations` dibuat oleh `tools/illustrations.py`.
