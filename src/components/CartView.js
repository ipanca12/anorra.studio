"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatRupiah } from "@/lib/format";
import CartItemRow from "@/components/CartItemRow";
import CheckoutSteps from "@/components/CheckoutSteps";

export default function CartView() {
  const { items, ready, subtotal, totalWeight, setQty, removeItem } = useCart();

  const hasIssue = items.some((i) => i.unavailable);
  const canCheckout = items.length > 0 && !hasIssue;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <h1 className="text-center font-heading text-2xl font-medium uppercase sm:text-[32px]">Keranjang</h1>
      <div className="mx-auto mb-8 mt-5 h-0.5 w-16 bg-ink" />

      <CheckoutSteps current={1} />

      {!ready ? (
        <p className="py-20 text-center text-mute">Memuat keranjang…</p>
      ) : items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-mute">Keranjangmu masih kosong.</p>
          <Link
            href="/#katalog"
            className="mt-8 inline-block bg-ink px-10 py-3.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#333]"
          >
            Mulai Belanja
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px]">
          <ul className="border-t border-line">
            {items.map((item) => (
              <CartItemRow key={item.key} item={item} onQty={setQty} onRemove={removeItem} />
            ))}
          </ul>

          <aside className="h-fit border border-line p-6 lg:sticky lg:top-28" aria-label="Ringkasan pesanan">
            <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.12em]">Ringkasan</h2>

            <dl className="space-y-3 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-mute">Subtotal</dt>
                <dd className="font-semibold tabular-nums">{formatRupiah(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Berat total</dt>
                <dd className="tabular-nums">{(totalWeight / 1000).toFixed(1)} kg</dd>
              </div>
            </dl>

            <p className="mt-4 border-t border-line pt-4 text-[12px] leading-relaxed text-soft">
              Ongkos kirim dan kode unik transfer dihitung di langkah berikutnya.
            </p>

            {hasIssue && (
              <p role="alert" className="mt-4 text-[13px] text-sale">
                Ada item yang tidak tersedia. Hapus dulu untuk melanjutkan.
              </p>
            )}

            {canCheckout ? (
              <Link
                href="/lanjut-9x4k"
                className="mt-6 block bg-ink py-4 text-center text-[13px] font-semibold uppercase tracking-[0.15em] text-white hover:bg-[#333]"
              >
                Lanjut ke Checkout
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="mt-6 block w-full cursor-not-allowed bg-[#ccc] py-4 text-[13px] font-semibold uppercase tracking-[0.15em] text-white"
              >
                Lanjut ke Checkout
              </button>
            )}

            <Link href="/#katalog" className="mt-4 block text-center text-[13px] text-mute underline underline-offset-4 hover:text-ink">
              Lanjut belanja
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
