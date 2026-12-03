import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { getStorefront } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/format";
import { ProductCard } from "@/components/product-card";
import { CalendarCard } from "@/components/calendar-card";
import { Countdown } from "@/components/client-ui";
import { Domu, DomuSays, EmptyState, cx } from "@/components/ui";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const kategori = typeof sp.kategori === "string" ? sp.kategori : null;
  const [{ batches, products }, settings] = await Promise.all([getStorefront(), getSettings()]);

  const openBatch = batches.find((b) => b.phase === "open") ?? null;
  const nextBatch = batches.find((b) => b.phase === "upcoming") ?? null;
  const featured = openBatch ?? nextBatch;
  const categories = [...new Set(products.map((p) => p.category))].sort();
  const shown = kategori ? products.filter((p) => p.category === kategori) : products;

  return (
    <div className="relative">

      {/* Hero: Domu + bubble over the batch card, as on the Domura home header */}
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6">
        <DomuSays pose="waving" className="relative z-0 -mb-10">
          {featured
            ? featured.phase === "open"
              ? "PO lagi buka! Pesan sebelum kuotanya habis, ya."
              : "Batch baru segera dibuka. Siap-siap!"
            : "Batch berikutnya lagi disiapkan."}
        </DomuSays>
        <div className="relative z-10 overflow-hidden rounded-[1.875rem] bg-cream-50 shadow-soft">
          <div className="grid items-center gap-2 md:grid-cols-[1.15fr_1fr]">
            <div className="px-6 pb-7 pt-6 sm:px-10 sm:py-10">
              {featured ? (
                <>
                  <span className={cx("chip", featured.phase === "open" ? "bg-orange-400 text-rust-600" : "bg-cream-200 text-ink-700")}>
                    {featured.phase === "open" ? "Pre-order dibuka" : "Segera dibuka"}
                  </span>
                  <h1 className="mt-3 text-[2rem] font-semibold leading-[1.1] sm:text-5xl">
                    {featured.name}
                  </h1>
                  <p className="mt-3 max-w-md text-[1.02rem] text-ink-700">
                    {featured.phase === "open"
                      ? `Pesan sebelum ${formatDate(featured.closeAt, { hour: "2-digit", minute: "2-digit", hour12: false })} WIB. Barang dikirim mulai ${formatDate(featured.shipEstimate)}.`
                      : `Dibuka ${formatDate(featured.openAt, { hour: "2-digit", minute: "2-digit", hour12: false })} WIB.`}
                  </p>
                  <div className="mt-5">
                    <p className="mb-2 text-sm text-ink-500">
                      {featured.phase === "open" ? "PO ditutup dalam" : "Dibuka dalam"}
                    </p>
                    <Countdown to={(featured.phase === "open" ? featured.closeAt : featured.openAt).toISOString()} />
                  </div>
                  <a href="#katalog" className="btn btn-primary mt-6 w-full sm:w-auto">
                    Lihat barang PO <ArrowDown size={18} strokeWidth={2.2} />
                  </a>
                </>
              ) : (
                <>
                  <span className="chip bg-cream-200 text-ink-700">Belum ada batch</span>
                  <h1 className="mt-3 text-[2rem] font-semibold leading-[1.1] sm:text-5xl">{settings.storeName}</h1>
                  <p className="mt-3 max-w-md text-ink-700">{settings.tagline}</p>
                  <p className="mt-3 max-w-md text-ink-700">
                    Batch berikutnya sedang disiapkan. Pantau Instagram atau WhatsApp kami untuk jadwalnya.
                  </p>
                </>
              )}
            </div>
            <div className="relative hidden h-full min-h-72 items-end justify-center bg-peach-200 md:flex">
              <Domu pose="cheering" className="relative z-10 mb-0 w-52" />
              <Domu pose="idle" className="absolute bottom-0 left-6 w-24 opacity-90" />
              <Domu pose="proud" className="absolute bottom-0 right-6 w-24 opacity-90" />
            </div>
          </div>
        </div>
      </section>

      {/* Catalogue */}
      <section id="katalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-12 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[1.75rem] font-semibold leading-tight">{batches.length > 1 ? "Barang yang bisa di-PO" : "Barang di batch ini"}</h2>
            <p className="mt-1 text-ink-500">
              Kuota terbatas. Kuota terkunci untukmu begitu pesanan dibuat.
            </p>
          </div>
        </div>

        {categories.length > 1 ? (
          <nav className="hide-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Kategori">
            <Link
              href="/#katalog"
              scroll={false}
              className={cx(
                "flex-none rounded-full border px-4 py-2 text-sm font-semibold",
                !kategori ? "border-nav bg-nav text-cream-50" : "border-line bg-cream-50 text-ink-700",
              )}
            >
              Semua
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                href={`/?kategori=${encodeURIComponent(c)}#katalog`}
                scroll={false}
                className={cx(
                  "flex-none rounded-full border px-4 py-2 text-sm font-semibold",
                  kategori === c ? "border-nav bg-nav text-cream-50" : "border-line bg-cream-50 text-ink-700",
                )}
              >
                {c}
              </Link>
            ))}
          </nav>
        ) : null}

        {shown.length === 0 ? (
          <EmptyState title="Belum ada barang untuk dipesan">
            Batch berikutnya sedang disiapkan. Coba cek lagi nanti, ya.
          </EmptyState>
        ) : (
          <div className="space-y-12">
            {batches
              .filter((b) => shown.some((p) => p.batchId === b.id))
              .map((b) => (
                <div key={b.id}>
                  {batches.length > 1 ? (
                    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="text-xl font-semibold">{b.name}</h3>
                      <span className={cx("chip", b.phase === "open" ? "bg-orange-400 text-rust-600" : "bg-cream-200 text-ink-700")}>
                        {b.phase === "open" ? `Tutup ${formatDate(b.closeAt, { year: undefined })}` : `Buka ${formatDate(b.openAt, { year: undefined })}`}
                      </span>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
                    {shown
                      .filter((p) => p.batchId === b.id)
                      .map((p, i) => (
                        <ProductCard key={p.id} p={p} index={i} />
                      ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* How it works + calendar */}
      <section id="cara-pesan" className="mx-auto grid max-w-6xl scroll-mt-20 gap-6 px-4 pt-16 sm:px-6 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-[1.875rem] bg-cream-50 p-6 shadow-soft sm:p-8">
          <h2 className="text-[1.75rem] font-semibold">Cara pre-order</h2>
          <p className="mt-1 text-ink-500">Empat langkah, tanpa perlu bikin akun.</p>
          <ol className="mt-6 space-y-4">
            {[
              ["Pilih barang & checkout", "Isi nama, nomor WA, dan alamat kirim."],
              ["Transfer sesuai total", "Termasuk 3 digit kode unik di belakang."],
              ["Kirim bukti lewat WhatsApp", "Tombolnya ada di halaman pembayaran."],
              ["Tunggu barang dikirim", "Nomor resi muncul di halaman lacak pesanan."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="tick mt-0.5 font-display text-xs font-bold">{i + 1}</span>
                <div>
                  <p className="font-display text-lg font-semibold leading-tight">{t}</p>
                  <p className="text-sm font-semibold text-ink-500">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/domu/camera.svg" alt="" className="-mb-8 ml-auto mt-2 w-28 sm:-mb-10" />
        </div>

        {featured ? (
          <CalendarCard
            marks={[
              ...(featured.phase === "upcoming"
                ? [{ key: "open", label: "Buka PO", date: featured.openAt.toISOString(), dateLabel: formatDate(featured.openAt) }]
                : []),
              { key: "close", label: "Tutup PO", date: featured.closeAt.toISOString(), dateLabel: formatDate(featured.closeAt) },
              { key: "ship", label: "Estimasi kirim", date: featured.shipEstimate.toISOString(), dateLabel: formatDate(featured.shipEstimate) },
            ]}
          />
        ) : null}
      </section>
    </div>
  );
}
