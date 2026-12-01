import { formatRupiah } from "@/lib/format";
import { btnDark } from "@/components/formStyles";

export default function OrderSummary({ items, subtotal, shipping, submitting, canSubmit }) {
  return (
    <aside className="h-fit border border-line bg-white p-6 lg:sticky lg:top-28" aria-label="Ringkasan pesanan">
      <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.12em]">Ringkasan Pesanan</h2>

      <ul className="space-y-3 border-b border-line pb-5">
        {items.map((i) => (
          <li key={i.key} className="flex justify-between gap-4 text-[13px]">
            <span className="min-w-0">
              <span className="block truncate font-medium">{i.name}</span>
              <span className="text-soft">
                Ukuran {i.size} · {i.qty} pcs
              </span>
            </span>
            <span className="shrink-0 tabular-nums">{formatRupiah(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-3 pt-5 text-[14px]">
        <div className="flex justify-between">
          <dt className="text-mute">Subtotal</dt>
          <dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-mute">Ongkos kirim</dt>
          <dd className="tabular-nums">{shipping == null ? "—" : formatRupiah(shipping)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-4 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatRupiah(subtotal + (shipping || 0))}</dd>
        </div>
      </dl>

      <p className="mt-4 text-[12px] leading-relaxed text-soft">
        Kode unik 3 digit ditambahkan ke total saat pesanan dibuat, dan muncul di halaman pembayaran.
      </p>

      <button type="submit" disabled={!canSubmit || submitting} className={`${btnDark} mt-6 w-full`}>
        {submitting ? "Membuat pesanan…" : "Buat Pesanan"}
      </button>
    </aside>
  );
}
