/* Runs DB migrations and first-time seed. Executed before `next build` and via `npm run db:migrate`. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { count } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { PROVINCES, defaultRateFor } from "../src/lib/provinces";

// Migrasi lewat koneksi langsung (non-pooler) jika tersedia.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

async function main() {
  if (!url) {
    console.log("[migrate] DATABASE_URL tidak ada — lewati migrasi.");
    return;
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  const db = drizzle(pool, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("[migrate] skema terbaru sudah diterapkan.");

  // Kunci sesi login, dibuat sekali dan disimpan di database.
  await db
    .insert(schema.settings)
    .values({ key: "authSecret", value: randomBytes(48).toString("base64url") })
    .onConflictDoNothing();

  // Owner pertama dari env (opsional; tanpa env, owner dibuat lewat /admin/setup).
  const [{ n: adminCount }] = await db.select({ n: count() }).from(schema.admins);
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (adminCount === 0 && email && password) {
    await db.insert(schema.admins).values({
      name: process.env.ADMIN_NAME?.trim() || "Owner",
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: "owner",
    });
    console.log(`[migrate] akun owner ${email} dibuat.`);
  }

  // Tarif ongkir awal per provinsi.
  const [{ n: rateCount }] = await db.select({ n: count() }).from(schema.shippingRates);
  if (rateCount === 0) {
    await db.insert(schema.shippingRates).values(
      PROVINCES.map((p) => ({ province: p, ...defaultRateFor(p) })),
    );
    console.log("[migrate] tarif ongkir awal dibuat.");
  }

  // Katalog contoh (sekali saja, saat toko masih kosong).
  const [{ n: batchCount }] = await db.select({ n: count() }).from(schema.batches);
  const [{ n: productCount }] = await db.select({ n: count() }).from(schema.products);
  if (batchCount === 0 && productCount === 0 && process.env.SEED_SAMPLE !== "false") {
    const day = 86_400_000;
    const now = Date.now();
    const [batch] = await db
      .insert(schema.batches)
      .values({
        name: "Batch Panen Desember",
        description: "Batch pertama Domura. Semua barang diproduksi setelah PO ditutup.",
        status: "active",
        openAt: new Date(now - day),
        closeAt: new Date(now + 14 * day),
        shipEstimate: new Date(now + 45 * day),
      })
      .returning();

    const sample = [
      {
        name: "Tote Bag Domu",
        slug: "tote-bag-domu",
        category: "Tas",
        description:
          "Tote kanvas 12 oz dengan sablon Domu si kucing oranye. Muat laptop 14 inci, ada kantong dalam untuk kunci dan dompet.",
        images: ["/illustrations/products/tote-kucing.svg"],
        variants: [{ name: "Natural", sku: "TOTE-NAT", price: 89000, weightGrams: 250, quota: 60 }],
      },
      {
        name: "Mug Senja",
        slug: "mug-senja",
        category: "Dapur",
        description:
          "Mug keramik 350 ml dengan glasir dua warna, dibakar ulang satu per satu. Aman untuk microwave dan mesin cuci piring.",
        images: ["/illustrations/products/mug-senja.svg"],
        variants: [{ name: "Oranye Senja", sku: "MUG-SNJ", price: 115000, weightGrams: 450, quota: 40 }],
        limitPerCustomer: 4,
      },
      {
        name: "Jurnal Ladang",
        slug: "jurnal-ladang",
        category: "Alat Tulis",
        description:
          "Buku catatan A5, 160 halaman kertas 100 gsm bertitik. Sampul kain hijau zaitun dengan pita pembatas.",
        images: ["/illustrations/products/jurnal-ladang.svg"],
        variants: [
          { name: "Dot Grid", sku: "JRN-DOT", price: 75000, weightGrams: 320, quota: 80 },
          { name: "Polos", sku: "JRN-PLS", price: 75000, weightGrams: 320, quota: 50 },
        ],
      },
      {
        name: "Set Pin Ladang",
        slug: "set-pin-ladang",
        category: "Aksesori",
        description: "Tiga pin enamel keras berlapis emas: bukit, bintang, dan Domu. Lengkap dengan kartu cetak.",
        images: ["/illustrations/products/pin-set-ladang.svg"],
        variants: [{ name: "Isi 3", sku: "PIN-SET3", price: 65000, weightGrams: 80, quota: 100 }],
      },
      {
        name: "Kaos Panen Raya",
        slug: "kaos-panen-raya",
        category: "Pakaian",
        description: "Kaos katun combed 24s warna krem, sablon plastisol. Potongan regular fit, cek tabel ukuran sebelum pesan.",
        images: ["/illustrations/products/kaos-panen.svg"],
        variants: [
          { name: "S", sku: "TEE-S", price: 139000, weightGrams: 200, quota: 20 },
          { name: "M", sku: "TEE-M", price: 139000, weightGrams: 210, quota: 30 },
          { name: "L", sku: "TEE-L", price: 139000, weightGrams: 220, quota: 30 },
          { name: "XL", sku: "TEE-XL", price: 149000, weightGrams: 240, quota: 20 },
        ],
      },
      {
        name: "Gantungan Domu",
        slug: "gantungan-domu",
        category: "Aksesori",
        description: "Boneka gantungan kunci 9 cm, bulu lembut dan jahitan rapat. Edisi batch ini saja.",
        images: ["/illustrations/products/gantungan-domu.svg"],
        variants: [{ name: "Standar", sku: "KEY-DOMU", price: 55000, weightGrams: 60, quota: 120 }],
        limitPerCustomer: 3,
      },
    ];
    let order = 0;
    for (const p of sample) {
      const [prod] = await db
        .insert(schema.products)
        .values({
          batchId: batch.id,
          name: p.name,
          slug: p.slug,
          category: p.category,
          description: p.description,
          images: p.images,
          limitPerCustomer: p.limitPerCustomer ?? null,
          sortOrder: order++,
        })
        .returning();
      await db
        .insert(schema.variants)
        .values(p.variants.map((v, i) => ({ ...v, productId: prod.id, sortOrder: i })));
    }
    console.log("[migrate] katalog contoh dibuat.");
  }

  await pool.end();
}

main().catch((err) => {
  console.error("[migrate] gagal:", err);
  process.exit(1);
});
