import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PLACEHOLDER_WA } from "@/lib/settings-defaults";
import { PROVINCES, defaultRateFor } from "@/lib/provinces";
import { displayPhone } from "@/lib/format";
import { deleteBank, toggleBank } from "@/actions/admin-settings";
import { cx } from "@/components/ui";
import { BankForm, RatesForm, StoreForm } from "./forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  await requireAdmin("owner");
  const [s, banks, rates] = await Promise.all([
    getSettings(),
    db.select().from(schema.bankAccounts).orderBy(asc(schema.bankAccounts.sortOrder), asc(schema.bankAccounts.id)),
    db.select().from(schema.shippingRates),
  ]);
  const rateRows = PROVINCES.map((p) => {
    const r = rates.find((x) => x.province === p) ?? defaultRateFor(p);
    return { province: p, ratePerKg: r.ratePerKg, etd: r.etd };
  });

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-semibold">Pengaturan</h1>
      <nav className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
        {[
          ["#toko", "Toko & pembayaran"],
          ["#rekening", "Rekening"],
          ["#ongkir", "Ongkir"],
        ].map(([h, l]) => (
          <a key={h} href={h} className="rounded-xl bg-cream-200 px-3 py-1.5 hover:bg-khaki-200">{l}</a>
        ))}
      </nav>

      <StoreForm
        initial={{
          ...s,
          waAdmin: s.waAdmin === PLACEHOLDER_WA ? "" : displayPhone(s.waAdmin),
        }}
      />

      <section id="rekening" className="card mt-8 scroll-mt-20 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Rekening tujuan transfer</h2>
        <p className="text-sm font-semibold text-ink-500">Tampil di halaman pembayaran. Pembeli memilih salah satu rekening yang aktif.</p>
        <ul className="mt-4 space-y-3">
          {banks.map((b) => (
            <li key={b.id} className={cx("rounded-2xl border-2 border-line bg-cream-100 p-3", !b.isActive && "opacity-60")}>
              <BankForm bank={b} />
              <div className="mt-2 flex gap-2 border-t-2 border-line/60 pt-2">
                <form action={toggleBank}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="active" value={b.isActive ? "0" : "1"} />
                  <button className="btn btn-ghost btn-sm" type="submit">{b.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
                </form>
                <form action={deleteBank}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="btn btn-ghost btn-sm text-berry-600" type="submit">Hapus</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-2xl border-2 border-dashed border-orange-500 p-3">
          <p className="mb-2 font-display font-semibold">Tambah rekening</p>
          <BankForm bank={null} />
        </div>
      </section>

      <RatesForm rows={rateRows} />
    </div>
  );
}
