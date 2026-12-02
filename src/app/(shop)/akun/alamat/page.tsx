import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db, schema } from "@/db";
import { requireCustomer } from "@/lib/auth";
import { displayPhone } from "@/lib/format";
import { PROVINCES } from "@/lib/provinces";
import { deleteAddress, setDefaultAddress } from "@/actions/account";
import { AddressForm } from "./address-form";

export const metadata: Metadata = { title: "Buku alamat" };

export default async function AddressPage() {
  const customer = await requireCustomer("/akun/alamat");
  const list = await db
    .select()
    .from(schema.addresses)
    .where(eq(schema.addresses.customerId, customer.id))
    .orderBy(desc(schema.addresses.isDefault), desc(schema.addresses.id));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/akun" className="btn btn-ghost -ml-3 mb-2">
        <ArrowLeft size={18} strokeWidth={2.6} /> Akun
      </Link>
      <h1 className="text-[2rem] font-semibold">Buku alamat</h1>
      <div className="mt-5 space-y-3">
        {list.length === 0 ? <p className="font-semibold text-ink-500">Belum ada alamat tersimpan.</p> : null}
        {list.map((a) => (
          <div key={a.id} className="card flex flex-wrap items-start gap-4 p-4 sm:p-5">
            <div className="mr-auto min-w-0 text-sm">
              <p className="font-display text-base font-semibold">
                {a.label} {a.isDefault ? <span className="chip ml-1 bg-orange-400">Utama</span> : null}
              </p>
              <p className="font-extrabold">{a.recipientName} · {displayPhone(a.recipientPhone)}</p>
              <p className="font-semibold text-ink-500">
                {a.detail}, {a.district}, {a.city}, {a.province} {a.postalCode}
              </p>
            </div>
            <div className="flex gap-2">
              {!a.isDefault ? (
                <form action={setDefaultAddress}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="btn btn-cream btn-sm" type="submit">Jadikan utama</button>
                </form>
              ) : null}
              <form action={deleteAddress}>
                <input type="hidden" name="id" value={a.id} />
                <button className="btn btn-ghost btn-sm text-berry-600" type="submit">Hapus</button>
              </form>
            </div>
          </div>
        ))}
      </div>
      <section className="card mt-8 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Tambah alamat</h2>
        <AddressForm provinces={[...PROVINCES]} />
      </section>
    </div>
  );
}
