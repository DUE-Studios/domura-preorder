import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: PageProps<"/akun/masuk">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/akun";
  if (await getCustomer()) redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/akun");
  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-10">
      <h1 className="text-[2rem] font-semibold">Masuk</h1>
      <p className="mt-1 font-semibold text-ink-500">Akun tidak wajib untuk belanja. Gunanya buat simpan alamat dan riwayat pesanan.</p>
      <LoginForm next={next} />
      <p className="mt-6 text-center font-semibold">
        Belum punya akun?{" "}
        <Link className="text-rust-600 underline underline-offset-4" href={`/akun/daftar?next=${encodeURIComponent(next)}`}>
          Daftar
        </Link>
      </p>
    </div>
  );
}
