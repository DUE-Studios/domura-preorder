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
      <header className="sticky top-0 z-30 border-b border-line/70 bg-cream-100/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="mr-auto flex items-center gap-2" aria-label={`${settings.storeName} beranda`}>
            <span className="grid h-9 w-9 place-items-center rounded-xl border-2 border-ink-900 bg-orange-400 font-display text-lg font-bold">
              {settings.storeName.slice(0, 1)}
            </span>
            <span className="font-display text-2xl font-semibold tracking-tight">{settings.storeName}</span>
          </Link>
          <Link
            href="/lacak"
            className="btn btn-ghost hidden sm:inline-flex"
          >
            <PackageSearch size={18} strokeWidth={2.4} /> Lacak pesanan
          </Link>
          <Link
            href="/lacak"
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-200 sm:hidden"
            aria-label="Lacak pesanan"
          >
            <PackageSearch size={21} strokeWidth={2.3} />
          </Link>
          <Link
            href={customer ? "/akun" : "/akun/masuk"}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-200 sm:w-auto sm:gap-2 sm:px-3 sm:flex sm:items-center"
            aria-label={customer ? "Akun saya" : "Masuk"}
          >
            <UserRound size={21} strokeWidth={2.3} />
            <span className="hidden font-display font-semibold sm:inline">
              {customer ? customer.name.split(" ")[0] : "Masuk"}
            </span>
          </Link>
          <CartBadge />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="relative mt-16 overflow-hidden bg-orange-400 text-ink-900">
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="block h-14 w-full -translate-y-px" aria-hidden>
          <path d="M0 0 H1440 V40 C1200 90 980 20 720 48 C460 76 240 20 0 56 Z" fill="var(--color-cream-100)" />
        </svg>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-10 pt-2 sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-display text-2xl font-semibold">{settings.storeName}</p>
            <p className="mt-2 max-w-xs text-sm font-semibold text-ink-700">{settings.tagline}</p>
          </div>
          <div className="text-sm font-semibold">
            <p className="font-display text-base">Bantuan</p>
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
          <div className="text-sm font-semibold">
            <p className="font-display text-base">Pembayaran</p>
            <p className="mt-2 text-ink-700">Transfer bank, lalu kirim bukti lewat WhatsApp. Dikirim dari {settings.originCity}.</p>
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
