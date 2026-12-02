"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-4">
      <div className="card max-w-md p-8 text-center">
        <h1 className="text-2xl font-semibold">Ada yang tidak beres</h1>
        <p className="mt-2 font-semibold text-ink-500">Halaman ini gagal dimuat. Coba lagi sebentar, ya.</p>
        <button type="button" className="btn btn-primary mt-5" onClick={() => retry()}>
          Coba lagi
        </button>
      </div>
    </div>
  );
}
