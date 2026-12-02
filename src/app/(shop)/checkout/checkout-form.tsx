"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { rupiah, weightLabel } from "@/lib/format";
import { placeOrder } from "@/actions/checkout";
import { useCartLines } from "@/components/use-cart-lines";
import { EmptyState, Notice, ProductImage, cx } from "@/components/ui";

type Address = {
  id: number;
  label: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  detail: string;
};

type Props = {
  batchId: number | null;
  provinces: string[];
  rates: Record<string, { ratePerKg: number; etd: string }>;
  terms: string;
  paymentHours: number;
  customer: { name: string; phone: string; email: string } | null;
  addresses: Address[];
};

type Form = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  addressDetail: string;
  note: string;
};

const SAVED_KEY = "domura-buyer-v1";
const noopSubscribe = () => () => {};

function fromAddress(a: Address) {
  return {
    recipientName: a.recipientName,
    recipientPhone: a.recipientPhone,
    province: a.province,
    city: a.city,
    district: a.district,
    postalCode: a.postalCode,
    addressDetail: a.detail,
  };
}

export function CheckoutForm(props: Props) {
  const router = useRouter();
  const { cart, lines, loading, failed, empty } = useCartLines(props.batchId);
  const firstAddr = props.addresses[0];
  const [form, setForm] = useState<Form>({
    customerName: props.customer?.name ?? "",
    customerPhone: props.customer?.phone ?? "",
    customerEmail: props.customer?.email ?? "",
    recipientName: "",
    recipientPhone: "",
    province: "",
    city: "",
    district: "",
    postalCode: "",
    addressDetail: "",
    note: "",
    ...(firstAddr ? fromAddress(firstAddr) : {}),
  });
  const [addrId, setAddrId] = useState<number | "new">(firstAddr ? firstAddr.id : "new");
  const [sameAsBuyer, setSameAsBuyer] = useState(!firstAddr);
  const [remember, setRemember] = useState(true);
  const [saveAddress, setSaveAddress] = useState(true);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const savedRaw = useSyncExternalStore(
    noopSubscribe,
    () => (props.customer ? null : window.localStorage.getItem(SAVED_KEY)),
    () => null,
  );
  let saved: Partial<Form> | null = null;
  try {
    saved = savedRaw ? (JSON.parse(savedRaw) as Partial<Form>) : null;
  } catch {
    saved = null;
  }
  const [savedDismissed, setSavedDismissed] = useState(false);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  if (empty) {
    return (
      <div className="mt-6">
        <EmptyState title="Keranjangmu masih kosong" action={<Link href="/#katalog" className="btn btn-primary">Lihat barang PO</Link>} />
      </div>
    );
  }
  if (failed) return <Notice tone="bad" className="mt-6">Keranjang gagal dimuat. Muat ulang halaman.</Notice>;
  if (loading) return <div className="mt-6 h-64 animate-pulse rounded-[1.75rem] bg-cream-200" />;

  const batchIds = new Set(lines.map((l) => l.batchId));
  if (batchIds.size > 1) {
    return (
      <Notice tone="warn" className="mt-6">
        Keranjang berisi barang dari beberapa batch. Kembali ke{" "}
        <Link href="/keranjang" className="underline">keranjang</Link> dan checkout per batch.
      </Notice>
    );
  }
  const problems = lines.filter((l) => l.problem);
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const weight = lines.reduce((s, l) => s + l.weightGrams * l.qty, 0);
  const rate = form.province ? props.rates[form.province] : null;
  const billableKg = Math.max(1, Math.ceil(weight / 1000));
  const shipping = rate ? billableKg * rate.ratePerKg : null;

  const recipientName = sameAsBuyer ? form.customerName : form.recipientName;
  const recipientPhone = sameAsBuyer ? form.customerPhone : form.recipientPhone;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = await placeOrder({
        items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        customerEmail: form.customerEmail,
        recipientName,
        recipientPhone,
        province: form.province,
        city: form.city,
        district: form.district,
        postalCode: form.postalCode,
        addressDetail: form.addressDetail,
        note: form.note,
        saveAddress: !!props.customer && addrId === "new" && saveAddress,
        agree: agree as true,
      });
      if (!res.ok) {
        const fields = { ...(res.fields ?? {}) };
        if (sameAsBuyer) {
          if (fields.recipientName && !fields.customerName) fields.customerName = fields.recipientName;
          if (fields.recipientPhone && !fields.customerPhone) fields.customerPhone = fields.recipientPhone;
        }
        setErrors(fields);
        setFormError(res.error);
        const first = document.querySelector("[aria-invalid='true']") as HTMLElement | null;
        first?.focus();
        return;
      }
      if (!props.customer) {
        try {
          if (remember) {
            window.localStorage.setItem(
              SAVED_KEY,
              JSON.stringify({ ...form, recipientName, recipientPhone, note: "" }),
            );
          } else {
            window.localStorage.removeItem(SAVED_KEY);
          }
        } catch {
          /* ignore */
        }
      }
      lines.forEach((l) => cart.remove(l.variantId));
      router.push(res.url);
    });
  }

  const field = (k: keyof Form, label: string, input: React.ReactNode, hint?: string) => (
    <div>
      <label htmlFor={k} className="field-label">
        {label}
      </label>
      {input}
      {errors[k] ? (
        <p className="mt-1 text-sm font-bold text-berry-600" id={`${k}-err`}>
          {errors[k]}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
  const inputProps = (k: keyof Form) => ({
    id: k,
    name: k,
    value: form[k],
    onChange: set(k),
    className: "field",
    "aria-invalid": errors[k] ? ("true" as const) : undefined,
    "aria-describedby": errors[k] ? `${k}-err` : undefined,
  });

  return (
    <form onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start" noValidate>
      <div className="space-y-6">
        {saved && !savedDismissed && !form.customerName ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-khaki-300 bg-khaki-200 px-4 py-3">
            <p className="text-sm font-bold">
              Pakai data terakhir: {saved.customerName}
              {saved.city ? `, ${saved.city}` : ""}?
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSavedDismissed(true)}>
                Tidak
              </button>
              <button
                type="button"
                className="btn btn-cream btn-sm"
                onClick={() => {
                  setForm((f) => ({ ...f, ...saved, note: "" }));
                  setSameAsBuyer(saved?.recipientName === saved?.customerName && saved?.recipientPhone === saved?.customerPhone);
                  setSavedDismissed(true);
                }}
              >
                Pakai
              </button>
            </div>
          </div>
        ) : null}

        <section className="card p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Data pemesan</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {field("customerName", "Nama lengkap", <input {...inputProps("customerName")} autoComplete="name" placeholder="Nama sesuai rekening juga boleh" />)}
            </div>
            {field(
              "customerPhone",
              "Nomor WhatsApp",
              <input {...inputProps("customerPhone")} inputMode="tel" autoComplete="tel" placeholder="0812xxxxxxxx" />,
              "Dipakai untuk lacak pesanan dan dihubungi admin.",
            )}
            {field(
              "customerEmail",
              "Email (opsional)",
              <input {...inputProps("customerEmail")} type="email" inputMode="email" autoComplete="email" placeholder="nama@email.com" disabled={!!props.customer} />,
            )}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Alamat pengiriman</h2>
          {props.addresses.length ? (
            <div className="mt-4 grid gap-2">
              {props.addresses.map((a) => (
                <label
                  key={a.id}
                  className={cx(
                    "flex cursor-pointer gap-3 rounded-2xl border-2 p-3",
                    addrId === a.id ? "border-ink-900 bg-cream-200" : "border-line",
                  )}
                >
                  <input
                    type="radio"
                    name="addr"
                    className="mt-1 accent-[#e58b3a]"
                    checked={addrId === a.id}
                    onChange={() => {
                      setAddrId(a.id);
                      setSameAsBuyer(false);
                      setForm((f) => ({ ...f, ...fromAddress(a) }));
                    }}
                  />
                  <span className="text-sm">
                    <span className="font-extrabold">{a.recipientName}</span> · {a.recipientPhone}
                    <br />
                    <span className="font-semibold text-ink-500">
                      {a.detail}, {a.district}, {a.city}, {a.province} {a.postalCode}
                    </span>
                  </span>
                </label>
              ))}
              <label
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 font-bold",
                  addrId === "new" ? "border-ink-900 bg-cream-200" : "border-line",
                )}
              >
                <input
                  type="radio"
                  name="addr"
                  className="accent-[#e58b3a]"
                  checked={addrId === "new"}
                  onChange={() => {
                    setAddrId("new");
                    setForm((f) => ({ ...f, recipientName: "", recipientPhone: "", province: "", city: "", district: "", postalCode: "", addressDetail: "" }));
                  }}
                />
                Alamat baru
              </label>
            </div>
          ) : null}

          {addrId === "new" ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="flex items-center gap-3 font-bold sm:col-span-2">
                <input type="checkbox" className="h-5 w-5 accent-[#4a2c1a]" checked={sameAsBuyer} onChange={(e) => setSameAsBuyer(e.target.checked)} />
                Penerima sama dengan pemesan
              </label>
              {!sameAsBuyer ? (
                <>
                  {field("recipientName", "Nama penerima", <input {...inputProps("recipientName")} autoComplete="shipping name" />)}
                  {field("recipientPhone", "No. HP penerima", <input {...inputProps("recipientPhone")} inputMode="tel" placeholder="0812xxxxxxxx" />)}
                </>
              ) : null}
              {field(
                "province",
                "Provinsi",
                <select {...inputProps("province")}>
                  <option value="">Pilih provinsi</option>
                  {props.provinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>,
              )}
              {field("city", "Kota / kabupaten", <input {...inputProps("city")} autoComplete="address-level2" placeholder="Contoh: Kota Bandung" />)}
              {field("district", "Kecamatan", <input {...inputProps("district")} placeholder="Contoh: Coblong" />)}
              {field("postalCode", "Kode pos", <input {...inputProps("postalCode")} inputMode="numeric" maxLength={5} autoComplete="postal-code" placeholder="40132" />)}
              <div className="sm:col-span-2">
                {field(
                  "addressDetail",
                  "Alamat lengkap",
                  <textarea {...inputProps("addressDetail")} rows={3} autoComplete="street-address" placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, patokan" />,
                )}
              </div>
              {props.customer ? (
                <label className="flex items-center gap-3 text-sm font-bold sm:col-span-2">
                  <input type="checkbox" className="h-5 w-5 accent-[#4a2c1a]" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                  Simpan ke buku alamat
                </label>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="card p-5 sm:p-6">
          {field(
            "note",
            "Catatan untuk penjual (opsional)",
            <textarea {...inputProps("note")} rows={2} maxLength={200} placeholder="Misal: titip di pos satpam" />,
            `${form.note.length}/200`,
          )}
        </section>
      </div>

      {/* Summary */}
      <aside className="card overflow-hidden lg:sticky lg:top-20">
        <div className="border-b-2 border-line bg-cream-200 px-5 py-3">
          <p className="font-display text-lg font-semibold">Ringkasan</p>
          {lines[0]?.batchName ? <p className="text-sm font-bold text-ink-500">{lines[0].batchName}</p> : null}
        </div>
        <ul className="max-h-72 space-y-3 overflow-y-auto px-5 py-4">
          {lines.map((l) => (
            <li key={l.variantId} className="flex gap-3">
              <ProductImage src={l.image} alt="" sizes="56px" className="h-14 w-14 flex-none rounded-xl border-2 border-ink-900 bg-peach-200" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-extrabold">{l.productName}</p>
                <p className="font-semibold text-ink-500">
                  {l.variantName !== "Standar" ? `${l.variantName} · ` : ""}
                  {l.qty} × {rupiah(l.price)}
                </p>
                {l.problem ? <p className="font-bold text-berry-600">{l.problem}</p> : null}
              </div>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t-2 border-dashed border-line px-5 py-4 text-sm font-semibold">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{rupiah(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>
              Ongkir Reguler
              <span className="block text-xs text-ink-500">
                {weightLabel(weight)} → {billableKg} kg{rate ? ` · ${rate.etd}` : ""}
              </span>
            </dt>
            <dd>{shipping === null ? <span className="text-ink-500">pilih provinsi</span> : rupiah(shipping)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Kode unik</dt>
            <dd className="text-ink-500">+ Rp1–999</dd>
          </div>
          <div className="flex items-end justify-between border-t-2 border-line pt-3">
            <dt className="font-display text-base">Perkiraan total</dt>
            <dd className="font-display text-2xl font-semibold">{shipping === null ? rupiah(subtotal) : rupiah(subtotal + shipping)}</dd>
          </div>
          <p className="text-xs text-ink-500">Total pasti (dengan kode unik) muncul di halaman pembayaran. Bayar dalam {props.paymentHours} jam.</p>
        </dl>
        <div className="space-y-3 border-t-2 border-line px-5 py-4">
          <label className="flex gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 flex-none accent-[#4a2c1a]"
              checked={agree}
              onChange={(e) => {
                setAgree(e.target.checked);
                if (errors.agree) setErrors((er) => ({ ...er, agree: undefined }));
              }}
              aria-invalid={errors.agree ? "true" : undefined}
            />
            <span>
              Saya paham syarat PO: {props.terms}
              {errors.agree ? <span className="mt-1 block font-bold text-berry-600">{errors.agree}</span> : null}
            </span>
          </label>
          {!props.customer ? (
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-[#4a2c1a]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Simpan data di perangkat ini
            </label>
          ) : null}
          {formError ? <Notice tone="bad">{formError}</Notice> : null}
          <button type="submit" className="btn btn-primary w-full" disabled={pending || problems.length > 0 || lines.length === 0}>
            {pending ? <Loader2 className="animate-spin" size={18} /> : null}
            {pending ? "Membuat pesanan…" : "Buat pesanan"}
          </button>
          {problems.length ? (
            <p className="text-center text-sm font-bold text-berry-600">
              Ada barang yang bermasalah. <Link href="/keranjang" className="underline">Cek keranjang</Link>.
            </p>
          ) : null}
        </div>
      </aside>
    </form>
  );
}
