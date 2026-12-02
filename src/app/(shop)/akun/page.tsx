import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { MapPin, LogOut } from "lucide-react";
import { db, schema } from "@/db";
import { requireCustomer } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/orders";
import { displayPhone, formatDateTime, rupiah } from "@/lib/format";
import { orderPath } from "@/lib/site-url";
import { logout } from "@/actions/account";
import { EmptyState, StatusPill } from "@/components/ui";
import { LinkOrderForm } from "./link-order-form";

export const metadata: Metadata = { title: "Akun saya" };

export default async function AccountPage() {
  const customer = await requireCustomer();
  await expireOverdueOrders();
  const orders = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.customerId, customer.id))
    .orderBy(desc(schema.orders.createdAt));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-ink-500">Halo,</p>
          <h1 className="text-[2rem] font-semibold leading-tight">{customer.name}</h1>
          <p className="font-semibold text-ink-500">
            {customer.email} · {displayPhone(customer.phone)}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/akun/alamat" className="btn btn-cream btn-sm">
            <MapPin size={16} strokeWidth={2.4} /> Alamat
          </Link>
          <form action={logout}>
            <button className="btn btn-ghost btn-sm" type="submit">
              <LogOut size={16} strokeWidth={2.4} /> Keluar
            </button>
          </form>
        </div>
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Riwayat pesanan</h2>
      <div className="mt-4 space-y-3">
        {orders.length === 0 ? (
          <EmptyState title="Belum ada pesanan" action={<Link href="/#katalog" className="btn btn-primary">Mulai belanja</Link>}>
            Pesanan yang kamu buat saat login akan muncul di sini.
          </EmptyState>
        ) : (
          orders.map((o) => (
            <Link
              key={o.id}
              href={orderPath(o.code, o.token)}
              className="card flex flex-wrap items-center gap-x-4 gap-y-2 p-4 transition hover:-translate-y-0.5 sm:p-5"
            >
              <div className="mr-auto">
                <p className="font-display text-lg font-semibold">{o.code}</p>
                <p className="text-sm font-semibold text-ink-500">
                  {o.batchName} · {formatDateTime(o.createdAt)}
                </p>
              </div>
              <p className="font-extrabold">{rupiah(o.total)}</p>
              <StatusPill status={o.status} />
            </Link>
          ))
        )}
      </div>

      <section className="card mt-10 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Pernah pesan tanpa login?</h2>
        <p className="mt-1 text-sm font-semibold text-ink-500">Masukkan kode pesanan dan nomor WA yang dipakai, pesanannya akan masuk ke riwayat ini.</p>
        <LinkOrderForm />
      </section>
    </div>
  );
}
