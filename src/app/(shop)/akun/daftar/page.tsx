import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCustomer } from "@/lib/auth";
import { displayPhone } from "@/lib/format";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar" };

export default async function RegisterPage({ searchParams }: PageProps<"/akun/daftar">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/akun";
  if (await getCustomer()) redirect("/akun");

  // Daftar dari pesanan tamu: isi otomatis dari data pesanan.
  const code = typeof sp.pesanan === "string" ? sp.pesanan : "";
  const token = typeof sp.t === "string" ? sp.t : "";
  let prefill: { name: string; phone: string; email: string } | null = null;
  if (code && token) {
    const [o] = await db
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.code, code), eq(schema.orders.token, token), isNull(schema.orders.customerId)));
    if (o) prefill = { name: o.customerName, phone: displayPhone(o.customerPhone), email: o.customerEmail ?? "" };
  }

  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-10">
      <h1 className="text-[2rem] font-semibold">Buat akun</h1>
      <p className="mt-1 font-semibold text-ink-500">
        {prefill ? `Pesanan ${code} akan langsung masuk ke riwayatmu.` : "Simpan alamat dan lihat semua pesananmu di satu tempat."}
      </p>
      <RegisterForm next={prefill ? "/akun" : next} prefill={prefill} linkCode={prefill ? code : ""} linkToken={prefill ? token : ""} />
      <p className="mt-6 text-center font-semibold">
        Sudah punya akun?{" "}
        <Link className="text-rust-600 underline underline-offset-4" href={`/akun/masuk?next=${encodeURIComponent(next)}`}>
          Masuk
        </Link>
      </p>
    </div>
  );
}
