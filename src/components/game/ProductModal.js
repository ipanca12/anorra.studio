"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { SIZES } from "@/lib/config";
import { discountPercent, formatRupiah } from "@/lib/format";

export default function ProductModal({ items: rackItems, start = 0, onClose, onCheckout }) {
  const { items, addItem } = useCart();
  const [pick, setPick] = useState(start);
  const product = rackItems[pick] || rackItems[0];
  const stock = product.sizes_stock || {};
  const [size, setSize] = useState("");
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const image = product.images?.[0] || product.image_url;
  const inCart = size ? items.find((i) => i.key === `${product.id}-${size}`)?.qty || 0 : 0;
  const stockOfSize = size ? Number(stock[size] || 0) : 0;
  const remaining = Math.max(0, stockOfSize - inCart);
  const off = discountPercent(product.price, product.compare_price);

  // Aturan stok sama dengan ProductPurchase di halaman produk
  function add() {
    if (!size) return setMsg({ error: true, text: "Pilih ukuran terlebih dahulu." }), false;
    if (remaining <= 0) return setMsg({ error: true, text: `Stok ukuran ${size} sudah semua di keranjang.` }), false;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      weight: product.weight,
      image_url: product.image_url,
      size,
      qty: 1,
      maxStock: stockOfSize,
    });
    setMsg({ error: false, text: "Ditambahkan ke keranjang." });
    return true;
  }

  function payNow() {
    if (!size) return setMsg({ error: true, text: "Pilih ukuran terlebih dahulu." });
    if (remaining > 0 && !add()) return;
    setTimeout(onCheckout, 150); // beri waktu keranjang tersimpan
  }

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 landscape:items-center landscape:justify-end landscape:bg-transparent landscape:pr-3 sm:landscape:pr-[6%]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-[#f6f6f6] p-5 text-ink shadow-2xl landscape:max-w-[340px] landscape:rounded-3xl landscape:max-h-[94dvh] [@media(max-height:520px)]:p-3"
      >
        <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-lg text-soft hover:bg-black/5">
          ✕
        </button>

        {rackItems.length > 1 && (
          <div className="mb-3 pr-8">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">Pilih produk lain</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {rackItems.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setPick(i); setSize(""); setMsg(null); }}
                  aria-pressed={i === pick}
                  className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 bg-[#dcdcdc] ${i === pick ? "border-ink" : "border-transparent"}`}
                  title={p.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {(p.images?.[0] || p.image_url) && <img src={p.images?.[0] || p.image_url} alt={p.name} className="h-full w-full object-contain" draggable={false} />}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 pr-6">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#dcdcdc] [@media(max-height:520px)]:h-16 [@media(max-height:520px)]:w-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {image && <img src={image} alt={product.name} className="h-full w-full object-contain" draggable={false} />}
          </div>
          <div className="min-w-0">
            <h2 className="font-heading text-[22px] font-medium leading-tight [@media(max-height:520px)]:text-[17px]">{product.name}</h2>
            <p className="mt-1 text-xl font-bold">{formatRupiah(product.price)}</p>
            {off > 0 && (
              <p className="text-xs text-mute">
                <span className="line-through">{formatRupiah(product.compare_price)}</span> · -{off}%
              </p>
            )}
          </div>
        </div>

        <hr className="my-4 border-line [@media(max-height:520px)]:my-2" />

        <label htmlFor="game-size" className="mb-1.5 block text-sm font-medium">Size</label>
        <select
          id="game-size"
          value={size}
          onChange={(e) => { setSize(e.target.value); setMsg(null); }}
          className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base"
        >
          <option value="">Pilih ukuran</option>
          {SIZES.map((s) => (
            <option key={s} value={s} disabled={Number(stock[s] || 0) <= 0}>
              {s}{Number(stock[s] || 0) <= 0 ? " (habis)" : ""}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-soft">
          {size ? (remaining > 0 ? `Sisa stok: ${remaining}` : "Stok habis / semua sudah di keranjang") : "Pilih ukuran untuk melihat sisa stok"}
        </p>

        {product.description && <p className="mt-3 line-clamp-3 [@media(max-height:520px)]:hidden text-sm leading-snug text-soft">{product.description}</p>}
        {msg && <p className={`mt-3 text-sm ${msg.error ? "text-sale" : "text-green-700"}`}>{msg.text}</p>}

        <button type="button" onClick={add} className="mt-4 w-full rounded-xl bg-black py-3.5 [@media(max-height:520px)]:mt-2 [@media(max-height:520px)]:py-2.5 text-sm font-semibold uppercase tracking-wide text-white shadow">
          + Tambah ke keranjang
        </button>
        <button type="button" onClick={payNow} className="mt-2 w-full rounded-xl bg-[#2b2b2b] py-3.5 [@media(max-height:520px)]:py-2.5 text-sm font-semibold uppercase tracking-wide text-white/90">
          Bayar sekarang
        </button>
      </div>
    </div>
  );
}
