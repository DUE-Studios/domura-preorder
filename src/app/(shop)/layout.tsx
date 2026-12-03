import Link from "next/link";
import { PackageSearch, UserRound } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getCustomer } from "@/lib/auth";
import { CartBadge } from "@/components/cart-badge";
import { displayPhone } from "@/lib/format";
import { PLACEHOLDER_WA } from "@/lib/settings-defaults";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const [settings, customer] = await Promise.all([getSettings(), getCustomer()]);
  return (
    <>
      <header className="sticky top-0 z-30 bg-cream-100/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="mr-auto flex items-center gap-2.5 text-nav" aria-label={`${settings.storeName} beranda`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/domu/domura-avatar.svg" alt="" className="h-9 w-9" />
            {settings.storeName.trim().toLowerCase() === "domura" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/domu/wordmark.svg" alt="" className="h-[18px] w-auto" />
            ) : (
              <span className="text-2xl font-semibold tracking-tight">{settings.storeName}</span>
            )}
          </Link>
          <Link
            href="/lacak"
            className="btn btn-ghost hidden sm:inline-flex"
          >
            <PackageSearch size={18} strokeWidth={1.75} /> Lacak pesanan
          </Link>
          <Link
            href="/lacak"
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-200 sm:hidden"
            aria-label="Lacak pesanan"
          >
            <PackageSearch size={21} strokeWidth={1.75} />
          </Link>
          <Link
            href={customer ? "/akun" : "/akun/masuk"}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-200 sm:w-auto sm:gap-2 sm:px-3 sm:flex sm:items-center"
            aria-label={customer ? "Akun saya" : "Masuk"}
          >
            <UserRound size={21} strokeWidth={1.75} />
            <span className="hidden font-medium sm:inline">
              {customer ? customer.name.split(" ")[0] : "Masuk"}
            </span>
          </Link>
          <CartBadge />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="relative mt-20 bg-nav text-cream-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/domu/idle.svg" alt="" className="absolute -top-[86px] right-6 w-20 sm:right-12" />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-10 pt-10 sm:grid-cols-3 sm:px-6">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/domu/logo-mark.svg" alt="" className="h-11 w-11" />
            <p className="mt-3 text-2xl font-semibold">{settings.storeName}</p>
            <p className="mt-2 max-w-xs text-sm text-cream-50/75">{settings.tagline}</p>
          </div>
          <div className="text-sm">
            <p className="text-base font-semibold">Bantuan</p>
            <ul className="mt-2 space-y-1.5">
              <li><Link className="underline-offset-4 hover:underline" href="/lacak">Lacak pesanan</Link></li>
              <li><Link className="underline-offset-4 hover:underline" href="/#cara-pesan">Cara pre-order</Link></li>
              {settings.waAdmin !== PLACEHOLDER_WA ? (
                <li>
                  <a className="underline-offset-4 hover:underline" href={`https://wa.me/${settings.waAdmin}`} target="_blank" rel="noreferrer">
                    WhatsApp {displayPhone(settings.waAdmin)}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
          <div className="text-sm">
            <p className="text-base font-semibold">Pembayaran</p>
            <p className="mt-2 text-cream-50/75">Transfer bank, lalu kirim bukti lewat WhatsApp. Dikirim dari {settings.originCity}.</p>
            {settings.instagram ? (
              <a className="mt-2 inline-block underline-offset-4 hover:underline" href={`https://instagram.com/${settings.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer">
                Instagram @{settings.instagram.replace(/^@/, "")}
              </a>
            ) : null}
          </div>
        </div>
      </footer>
    </>
  );
}
