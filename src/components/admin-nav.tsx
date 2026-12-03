"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Boxes, CalendarDays, LayoutDashboard, Menu, Receipt, Settings, UserCog, Users, X } from "lucide-react";
import { cx } from "./ui";

type Item = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };
const ITEMS: Item[] = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/pesanan", label: "Pesanan", icon: Receipt },
  { href: "/admin/batch", label: "Batch PO", icon: CalendarDays },
  { href: "/admin/produk", label: "Produk", icon: Boxes },
  { href: "/admin/pelanggan", label: "Pelanggan", icon: Users },
];
const OWNER_ITEMS: Item[] = [
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
  { href: "/admin/staf", label: "Staf", icon: UserCog },
];

function NavList({ isOwner, badge, onNavigate }: { isOwner: boolean; badge: number; onNavigate?: () => void }) {
  const path = usePathname();
  const items = isOwner ? [...ITEMS, ...OWNER_ITEMS] : ITEMS;
  return (
    <ul className="space-y-1">
      {items.map((it) => {
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        const Icon = it.icon;
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              onClick={onNavigate}
              className={cx(
                "flex items-center gap-3 rounded-full px-4 py-2.5 font-medium transition",
                active ? "bg-nav text-cream-50" : "hover:bg-cream-200",
              )}
            >
              <Icon size={19} strokeWidth={1.75} />
              <span className="mr-auto">{it.label}</span>
              {it.href === "/admin/pesanan" && badge > 0 ? (
                <span className="grid min-w-6 place-items-center rounded-full bg-orange-500 px-1.5 text-xs font-semibold text-white">{badge}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminSidebar({ isOwner, badge, footer, brand }: { isOwner: boolean; badge: number; footer: React.ReactNode; brand: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b-2 border-line bg-cream-100/95 px-4 backdrop-blur lg:hidden">
        <button type="button" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-cream-200" onClick={() => setOpen(true)} aria-label="Buka menu">
          <Menu size={22} />
        </button>
        <span className="font-display text-lg font-semibold">Admin {brand}</span>
        {badge > 0 ? (
          <Link href="/admin/pesanan?status=awaiting_verification" className="chip ml-auto bg-orange-400 text-rust-600">
            {badge} perlu dicek
          </Link>
        ) : null}
      </div>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-ink-900/40" aria-label="Tutup menu" onClick={() => setOpen(false)} />
          <nav className="absolute inset-y-0 left-0 flex w-72 flex-col bg-cream-50 p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-xl font-semibold">Admin {brand}</span>
              <button className="grid h-10 w-10 place-items-center rounded-xl hover:bg-cream-200" onClick={() => setOpen(false)} aria-label="Tutup">
                <X size={20} />
              </button>
            </div>
            <NavList isOwner={isOwner} badge={badge} onNavigate={() => setOpen(false)} />
            <div className="mt-auto">{footer}</div>
          </nav>
        </div>
      ) : null}
      {/* Desktop sidebar */}
      <nav className="sticky top-0 hidden h-dvh w-64 flex-none flex-col border-r-2 border-line bg-cream-50 p-4 lg:flex">
        <div className="mb-6 flex items-center gap-2 px-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/domu/domura-avatar.svg" alt="" className="h-9 w-9" />
          <span className="text-xl font-semibold">Admin {brand}</span>
        </div>
        <NavList isOwner={isOwner} badge={badge} />
        <div className="mt-auto">{footer}</div>
      </nav>
    </>
  );
}
