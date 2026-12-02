"use client";

import { useEffect } from "react";
import CheckoutForm from "@/components/checkout/CheckoutForm";

// Checkout asli (data penerima, alamat, lokasi, kurir, ringkasan, buat pesanan) ditampilkan di dalam game.
export default function CheckoutPanel({ onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 landscape:items-center landscape:justify-end landscape:bg-transparent landscape:pr-3 sm:landscape:pr-[6%]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Checkout" onClick={(e) => e.stopPropagation()} className="max-h-[94dvh] w-full overflow-y-auto rounded-t-3xl bg-[#f6f6f6] p-5 text-ink shadow-2xl landscape:max-w-[460px] landscape:rounded-3xl [@media(max-height:520px)]:p-3">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="font-heading text-[26px] font-medium uppercase leading-[1.05] [@media(max-height:520px)]:text-[18px]">Checkout<br />ke dunia nyata</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg text-soft hover:bg-black/5">✕</button>
        </div>
        <CheckoutForm compact />
        <button type="button" onClick={onClose} className="mt-6 block w-full text-center text-sm font-semibold uppercase tracking-wide underline">
          Kembali bermain
        </button>
      </div>
    </div>
  );
}
