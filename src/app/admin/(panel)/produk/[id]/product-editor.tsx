"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { saveProduct, uploadProductImage } from "@/actions/admin-products";
import { useFormAction } from "@/components/use-form-action";
import { PendingButton } from "@/components/pending-button";
import { Notice, ProductImage, cx } from "@/components/ui";
import { slugify } from "@/lib/format";

type V = {
  id?: number;
  name: string;
  sku: string;
  price: number;
  weightGrams: number;
  quota: number | null;
  isActive: boolean;
  reserved: number;
};

type Initial = {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  batchId: number | null;
  limitPerCustomer: number | null;
  isActive: boolean;
  sortOrder: number;
  images: string[];
  variants: V[];
};

const digits = (s: string) => s.replace(/[^\d]/g, "");

export function ProductEditor({
  initial,
  batches,
  categories,
}: {
  initial: Initial;
  batches: { id: number; name: string }[];
  categories: string[];
}) {
  const { state, onSubmit, pending } = useFormAction(saveProduct);
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);
  const [images, setImages] = useState<string[]>(initial.images);
  const [variants, setVariants] = useState<V[]>(initial.variants);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const updateVariant = (i: number, patch: Partial<V>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploadError(null);
    setUploading(true);
    for (const file of Array.from(files).slice(0, 8 - images.length)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadProductImage(fd);
      if ("error" in res) {
        setUploadError(res.error);
        break;
      }
      setImages((imgs) => [...imgs, res.url]);
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  const move = (i: number, dir: -1 | 1) =>
    setImages((imgs) => {
      const next = [...imgs];
      const j = i + dir;
      if (j < 0 || j >= next.length) return imgs;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6">
      <input type="hidden" name="id" value={initial.id} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input
        type="hidden"
        name="variants"
        value={JSON.stringify(variants.map(({ reserved, ...v }) => { void reserved; return v; }))}
      />

      <section className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="name">Nama produk</label>
          <input
            id="name"
            name="name"
            className="field"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            required
          />
        </div>
        <div>
          <label className="field-label" htmlFor="slug">Slug (alamat halaman)</label>
          <input
            id="slug"
            name="slug"
            className="field"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
          <p className="hint">/produk/{slugify(slug || name) || "…"}</p>
        </div>
        <div>
          <label className="field-label" htmlFor="category">Kategori</label>
          <input id="category" name="category" className="field" list="categories" defaultValue={initial.category} placeholder="Pakaian, Aksesori, …" required />
          <datalist id="categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="field-label" htmlFor="batchId">Batch PO</label>
          <select id="batchId" name="batchId" className="field" defaultValue={initial.batchId ?? ""}>
            <option value="">Tanpa batch (tidak tampil di toko)</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="limitPerCustomer">Batas beli per pembeli</label>
          <input id="limitPerCustomer" name="limitPerCustomer" className="field" inputMode="numeric" defaultValue={initial.limitPerCustomer ?? ""} placeholder="Kosongkan jika tanpa batas" />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="description">Deskripsi</label>
          <textarea id="description" name="description" className="field" rows={5} defaultValue={initial.description} placeholder="Bahan, ukuran, cara perawatan, catatan PO" />
        </div>
        <div>
          <label className="field-label" htmlFor="sortOrder">Urutan tampil</label>
          <input id="sortOrder" name="sortOrder" className="field" inputMode="numeric" defaultValue={initial.sortOrder} />
          <p className="hint">Angka kecil tampil lebih dulu.</p>
        </div>
        <label className="flex items-center gap-3 self-center font-bold">
          <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="h-5 w-5 accent-[#4a2c1a]" />
          Tampilkan di toko
        </label>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Foto</h2>
            <p className="text-sm font-semibold text-ink-500">Maks. 8 foto, masing-masing ≤ 4 MB. Foto pertama jadi sampul. Disarankan rasio 1:1.</p>
          </div>
          <label className={cx("btn btn-cream btn-sm", (uploading || images.length >= 8) && "pointer-events-none opacity-50")}>
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
            {uploading ? "Mengunggah…" : "Tambah foto"}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="sr-only" onChange={(e) => handleFiles(e.target.files)} />
          </label>
        </div>
        {uploadError ? <Notice tone="bad" className="mt-3">{uploadError}</Notice> : null}
        {images.length ? (
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {images.map((src, i) => (
              <li key={src} className="relative">
                <ProductImage src={src} alt={`Foto ${i + 1}`} sizes="160px" className="aspect-square rounded-2xl border-2 border-ink-900 bg-peach-200" />
                {i === 0 ? <span className="chip absolute left-1.5 top-1.5 bg-cream-50 text-[0.65rem]">Sampul</span> : null}
                <div className="mt-1.5 flex justify-center gap-1">
                  <button type="button" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-cream-200 disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Geser kiri"><ArrowUp size={15} className="-rotate-90" /></button>
                  <button type="button" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-cream-200 disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Geser kanan"><ArrowDown size={15} className="-rotate-90" /></button>
                  <button type="button" className="grid h-8 w-8 place-items-center rounded-lg text-berry-600 hover:bg-cream-200" onClick={() => setImages((imgs) => imgs.filter((x) => x !== src))} aria-label="Hapus foto"><X size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl border-2 border-dashed border-line px-4 py-8 text-center font-semibold text-ink-500">Belum ada foto.</p>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Varian, harga & kuota</h2>
            <p className="text-sm font-semibold text-ink-500">Satu varian bernama &quot;Standar&quot; untuk produk tanpa pilihan. Kuota kosong = tanpa batas.</p>
          </div>
          <button
            type="button"
            className="btn btn-cream btn-sm"
            onClick={() => setVariants((vs) => [...vs, { name: "", sku: "", price: vs[vs.length - 1]?.price ?? 0, weightGrams: vs[vs.length - 1]?.weightGrams ?? 200, quota: null, isActive: true, reserved: 0 }])}
          >
            <Plus size={16} /> Varian
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {variants.map((v, i) => (
            <div key={v.id ?? `new-${i}`} className={cx("grid gap-3 rounded-2xl border-2 border-line bg-cream-100 p-3 sm:grid-cols-[1.2fr_1fr_1fr_0.8fr_0.9fr_auto] sm:items-end", !v.isActive && "opacity-60")}>
              <div>
                <label className="field-label">Nama varian</label>
                <input className="field" value={v.name} onChange={(e) => updateVariant(i, { name: e.target.value })} placeholder="M / Merah / Isi 3" />
              </div>
              <div>
                <label className="field-label">Harga (Rp)</label>
                <input className="field" inputMode="numeric" value={v.price ? v.price.toLocaleString("id-ID") : ""} onChange={(e) => updateVariant(i, { price: Number(digits(e.target.value) || 0) })} placeholder="0" />
              </div>
              <div>
                <label className="field-label">Kuota</label>
                <input className="field" inputMode="numeric" value={v.quota ?? ""} onChange={(e) => updateVariant(i, { quota: digits(e.target.value) ? Number(digits(e.target.value)) : null })} placeholder="∞" />
                {v.reserved > 0 ? <p className="hint">Sudah dipesan {v.reserved}</p> : null}
              </div>
              <div>
                <label className="field-label">Berat (g)</label>
                <input className="field" inputMode="numeric" value={v.weightGrams || ""} onChange={(e) => updateVariant(i, { weightGrams: Number(digits(e.target.value) || 0) })} />
              </div>
              <div>
                <label className="field-label">SKU</label>
                <input className="field" value={v.sku} onChange={(e) => updateVariant(i, { sku: e.target.value })} placeholder="opsional" />
              </div>
              <div className="flex items-center gap-1 sm:pb-1.5">
                <label className="flex items-center gap-2 px-1 text-sm font-bold" title="Aktif">
                  <input type="checkbox" className="h-5 w-5 accent-[#4a2c1a]" checked={v.isActive} onChange={(e) => updateVariant(i, { isActive: e.target.checked })} />
                  <span className="sm:sr-only">Aktif</span>
                </label>
                <button
                  type="button"
                  className="grid h-10 w-10 place-items-center rounded-xl text-berry-600 hover:bg-cream-200 disabled:opacity-30"
                  onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))}
                  disabled={variants.length === 1}
                  aria-label="Hapus varian"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink-900 bg-cream-50 p-3 shadow-[0_3px_0_0_#4a2c1a]">
        <PendingButton pending={pending || uploading} pendingText="Menyimpan…">
          {initial.id ? "Simpan produk" : "Buat produk"}
        </PendingButton>
        {state?.error ? <p className="text-sm font-bold text-berry-600">{state.error}</p> : null}
        {state?.ok ? <p className="text-sm font-bold text-leaf-600">{state.ok}</p> : null}
      </div>
    </form>
  );
}
