import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-cream-100 px-4">
      <div className="card max-w-md overflow-hidden text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/domu/thinking.svg" alt="" className="mx-auto mt-8 w-28" />
        <div className="px-6 pb-8 pt-4">
          <h1 className="text-3xl font-semibold">Halaman tidak ada</h1>
          <p className="mt-2 font-semibold text-ink-500">Mungkin link-nya terpotong, atau barangnya sudah diturunkan.</p>
          <Link href="/" className="btn btn-primary mt-5">Kembali ke beranda</Link>
        </div>
      </div>
    </div>
  );
}
