"use client";

import { useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { SIZES } from "@/lib/config";
import { formatRupiah } from "@/lib/format";

// Isi keranjang di dalam game: ubah jumlah, ganti ukuran, batalkan item, lanjut checkout.
export default function CartPanel({ products, onClose, onCheckout }) {
  const { items, addItem, setQty, removeItem, subtotal } = useCart();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function changeSize(item, size) {
    const stock = Number(products.find((p) => p.id === item.productId)?.sizes_stock?.[size] || 0);
    if (stock <= 0) return;
    removeItem(item.key);
    addItem({ ...item, size, maxStock: stock, qty: Math.min(item.qty, stock) }); // digabung otomatis kalau ukuran itu sudah ada
  }

  const blocked = items.some((i) => i.unavailable);

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 landscape:items-center landscape:justify-end landscape:bg-transparent landscape:pr-3 sm:landscape:pr-[6%]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Keranjang" onClick={(e) => e.stopPropagation()} className="max-h-[94dvh] w-full overflow-y-auto rounded-t-3xl bg-[#f6f6f6] p-5 text-ink shadow-2xl landscape:max-w-[400px] landscape:rounded-3xl [@media(max-height:520px)]:p-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-[22px] font-medium uppercase [@media(max-height:520px)]:text-[17px]">Keranjang</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-soft hover:bg-black/5">✕</button>
        </div>

        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-soft">Keranjang masih kosong. Dekati rak lalu pilih baju.</p>
        ) : (
          <ul className="divide-y divide-black/10">
            {items.map((i) => {
              const stock = products.find((p) => p.id === i.productId)?.sizes_stock || {};
              const sizes = SIZES.filter((s) => Number(stock[s] || 0) > 0 || s === i.size);
              const atMax = i.maxStock > 0 && i.qty >= i.maxStock;
              return (
                <li key={i.key} className="flex gap-3 py-3">
                  {i.image_url && <img src={i.image_url} alt="" className="h-20 w-16 shrink-0 rounded object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{i.name}</p>
                    <p className="text-[13px] tabular-nums text-soft">{formatRupiah(i.price)}</p>
                    {i.unavailable && <p className="text-[12px] text-sale">Stok habis, ganti ukuran atau hapus.</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <select value={i.size} onChange={(e) => changeSize(i, e.target.value)} aria-label="Ukuran" className="rounded border border-black/20 bg-white px-2 py-1 text-[13px]">
                        {sizes.map((s) => <option key={s} value={s}>{s}{Number(stock[s] || 0) > 0 ? "" : " (habis)"}</option>)}
                      </select>
                      <div className="inline-flex items-center rounded border border-black/20 bg-white">
                        <button type="button" aria-label="Kurangi" disabled={i.unavailable || i.qty <= 1} onClick={() => setQty(i.key, i.qty - 1)} className="h-8 w-8 disabled:text-[#ccc]">−</button>
                        <span className="w-7 text-center text-[13px] tabular-nums">{i.qty}</span>
                        <button type="button" aria-label="Tambah" disabled={i.unavailable || atMax} onClick={() => setQty(i.key, i.qty + 1)} className="h-8 w-8 disabled:text-[#ccc]">+</button>
                      </div>
                      <button type="button" onClick={() => removeItem(i.key)} className="ml-auto text-[12px] text-soft underline underline-offset-4">Batalkan</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {items.length > 0 && (
          <div className="mt-3 flex items-center justify-between border-t border-black/10 pt-3 text-[15px] font-semibold">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(subtotal)}</span>
          </div>
        )}
        <button type="button" disabled={items.length === 0 || blocked} onClick={onCheckout} className="mt-3 w-full rounded-lg bg-black py-3 text-[13px] font-semibold uppercase tracking-wide text-white disabled:opacity-40">
          Checkout
        </button>
        <button type="button" onClick={onClose} className="mt-3 block w-full text-center text-sm font-semibold uppercase tracking-wide underline">Lanjut belanja</button>
      </div>
    </div>
  );
}
