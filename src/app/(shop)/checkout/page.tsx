import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCustomer } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { storeReadiness } from "@/lib/readiness";
import { PROVINCES, defaultRateFor } from "@/lib/provinces";
import { displayPhone } from "@/lib/format";
import { Notice } from "@/components/ui";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const sp = await searchParams;
  const batch = Number(typeof sp.batch === "string" ? sp.batch : NaN);
  const [customer, settings, readiness, rates] = await Promise.all([
    getCustomer(),
    getSettings(),
    storeReadiness(),
    db.select().from(schema.shippingRates).orderBy(asc(schema.shippingRates.province)),
  ]);
  const addresses = customer
    ? await db
        .select()
        .from(schema.addresses)
        .where(eq(schema.addresses.customerId, customer.id))
        .orderBy(desc(schema.addresses.isDefault), desc(schema.addresses.id))
    : [];

  const rateMap: Record<string, { ratePerKg: number; etd: string }> = {};
  for (const p of PROVINCES) rateMap[p] = defaultRateFor(p);
  for (const r of rates) rateMap[r.province] = { ratePerKg: r.ratePerKg, etd: r.etd };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <h1 className="text-[2rem] font-semibold">Checkout</h1>
      {!customer ? (
        <p className="mt-1 font-semibold text-ink-500">
          Tidak perlu akun. Sudah punya?{" "}
          <Link href="/akun/masuk?next=/checkout" className="text-rust-600 underline underline-offset-4">
            Masuk
          </Link>{" "}
          untuk pakai alamat tersimpan.
        </p>
      ) : null}
      {!readiness.ready ? (
        <Notice tone="warn" className="mt-4">
          Toko belum siap menerima pembayaran ({readiness.missing.join(" dan ")} belum diatur). Kamu tetap bisa mengisi
          data, tapi pesanan belum bisa dibuat.
        </Notice>
      ) : null}
      <CheckoutForm
        batchId={Number.isInteger(batch) ? batch : null}
        provinces={[...PROVINCES]}
        rates={rateMap}
        terms={settings.poTerms}
        paymentHours={settings.paymentHours}
        customer={customer ? { name: customer.name, phone: displayPhone(customer.phone), email: customer.email } : null}
        addresses={addresses.map((a) => ({
          id: a.id,
          label: a.label,
          recipientName: a.recipientName,
          recipientPhone: displayPhone(a.recipientPhone),
          province: a.province,
          city: a.city,
          district: a.district,
          postalCode: a.postalCode,
          detail: a.detail,
        }))}
      />
    </div>
  );
}
