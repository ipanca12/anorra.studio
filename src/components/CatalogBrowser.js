"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { CATALOG_TITLE, CATEGORIES } from "@/lib/config";

const FILTERS = ["Semua", ...CATEGORIES];

export default function CatalogBrowser({ products, error = false }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const searchRef = useRef(null);

  // Ikon cari di navbar membuka halaman ini dengan #cari
  useEffect(() => {
    if (window.location.hash === "#cari") searchRef.current?.focus();
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => (category === "Semua" || p.category === category) && (!q || p.name.toLowerCase().includes(q)));
  }, [products, query, category]);

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-12 sm:py-16">
      <h1 className="text-center font-heading text-3xl font-bold uppercase tracking-[0.02em] sm:text-[40px]">{CATALOG_TITLE}</h1>
      <div className="mx-auto mb-10 mt-5 h-0.5 w-16 bg-ink" />

      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <input
          id="cari"
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari produk…"
          aria-label="Cari produk"
          className="w-full rounded-full border border-black/15 bg-white px-5 py-3 text-[14px] outline-none focus:border-ink sm:max-w-xs"
        />
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filter kategori">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={category === f}
              onClick={() => setCategory(f)}
              className={`whitespace-nowrap rounded-full border px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.05em] transition-colors ${
                category === f ? "border-ink bg-ink text-white" : "border-black/15 hover:border-ink"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="py-16 text-center text-mute">Produk belum bisa dimuat. Periksa konfigurasi Supabase lalu muat ulang halaman.</p>
      ) : shown.length === 0 ? (
        <p className="py-16 text-center text-mute">{products.length === 0 ? "Belum ada produk." : "Tidak ada produk yang cocok."}</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-20">
          {shown.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
