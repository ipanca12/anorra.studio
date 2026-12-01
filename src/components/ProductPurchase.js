"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { isSoldOut } from "@/lib/format";
import { SIZES } from "@/lib/config";

export default function ProductPurchase({ product }) {
  const { items, ready, addItem } = useCart();
  const stock = product.sizes_stock || {};
  const soldOut = isSoldOut(stock);

  const [size, setSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState(null); // { type: "error" | "ok", text }

  const key = size ? `${product.id}-${size}` : null;
  const inCart = ready && key ? items.find((i) => i.key === key)?.qty || 0 : 0;
  const stockOfSize = size ? Number(stock[size] || 0) : 0;
  const remaining = Math.max(0, stockOfSize - inCart);

  function selectSize(s) {
    setSize(s);
    setQty(1);
    setMessage(null);
  }

  function handleAdd() {
    if (!size) return setMessage({ type: "error", text: "Pilih ukuran terlebih dahulu." });
    if (remaining <= 0)
      return setMessage({ type: "error", text: `Semua stok ukuran ${size} sudah ada di keranjangmu.` });

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      weight: product.weight,
      image_url: product.image_url,
      size,
      qty: Math.min(qty, remaining),
      maxStock: stockOfSize,
    });
    setQty(1);
    setMessage({ type: "ok", text: "Ditambahkan ke keranjang." });
  }

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.12em]">Ukuran</span>
        {size && <span className="text-xs text-soft">Terpilih: {size}</span>}
      </div>

      <div className="grid grid-cols-4 gap-2" role="group" aria-label="Pilih ukuran">
        {SIZES.map((s) => {
          const n = Number(stock[s] || 0);
          const available = n > 0;
          const selected = size === s;
          return (
            <button
              key={s}
              type="button"
              disabled={!available}
              aria-pressed={selected}
              onClick={() => selectSize(s)}
              className={`flex flex-col items-center gap-0.5 border py-3 transition-colors ${
                selected
                  ? "border-ink bg-ink text-white"
                  : available
                  ? "border-line hover:border-ink"
                  : "cursor-not-allowed border-line text-[#ccc]"
              }`}
            >
              <span className={`text-sm font-semibold ${!available ? "line-through" : ""}`}>{s}</span>
              <span
                className={`text-[11px] ${
                  !available ? "" : selected ? "text-white/70" : n <= 3 ? "text-sale" : "text-soft"
                }`}
              >
                {available ? `Sisa ${n}` : "Habis"}
              </span>
            </button>
          );
        })}
      </div>

      {!soldOut && (
        <div className="mt-6">
          <span className="mb-3 block text-xs font-semibold uppercase tracking-[0.12em]">Jumlah</span>
          <div className="inline-flex items-center border border-line">
            <button
              type="button"
              aria-label="Kurangi jumlah"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              className="h-11 w-11 text-lg disabled:text-[#ccc]"
            >
              −
            </button>
            <span className="w-12 text-center text-sm font-medium tabular-nums" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Tambah jumlah"
              onClick={() => setQty((q) => Math.min(Math.max(remaining, 1), q + 1))}
              disabled={!size || qty >= remaining}
              className="h-11 w-11 text-lg disabled:text-[#ccc]"
            >
              +
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={soldOut}
        className="mt-8 w-full bg-ink py-4 text-[13px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#333] disabled:cursor-not-allowed disabled:bg-[#ccc]"
      >
        {soldOut ? "Sold Out" : "Tambah ke Keranjang"}
      </button>

      <div aria-live="polite" className="mt-3 min-h-[1.5rem] text-[13px]">
        {message?.type === "error" && <p className="text-sale">{message.text}</p>}
        {message?.type === "ok" && (
          <p>
            {message.text}{" "}
            <Link href="/keranjang" className="font-semibold underline underline-offset-4">
              Lihat keranjang →
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
