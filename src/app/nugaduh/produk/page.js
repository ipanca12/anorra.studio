"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SIZES } from "@/lib/config";
import { formatRupiah, isSoldOut } from "@/lib/format";
import { removeProductImage } from "@/lib/upload";
import ProductForm from "@/components/admin/ProductForm";
import SortableList, { GripIcon } from "@/components/admin/SortableList";
import { PlusIcon, SearchIcon } from "@/components/admin/AdminIcons";
import { btnPrimary, btnSm, cardClass, inputClass } from "@/components/admin/ui";

const productKey = (p) => p.id;
const iconBtn =
  "flex h-10 w-10 items-center justify-center rounded-md border border-line text-sm text-ink hover:border-ink hover:bg-ink hover:text-inkfg disabled:pointer-events-none disabled:opacity-30";

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-block rounded-md px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] ${
        active ? "bg-[#CFE5D0] text-[#2F6B35] dark:bg-[#12301a] dark:text-[#6fcf7a]" : "bg-wash text-mute"
      }`}
    >
      {active ? "Aktif" : "Arsip"}
    </span>
  );
}

function Thumb({ src, className = "h-16 w-12" }) {
  return (
    <div className={`${className} shrink-0 overflow-hidden rounded-md border border-line bg-wash`}>
      {src && <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />}
    </div>
  );
}

function Stock({ p }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] tabular-nums">
      {SIZES.map((s) => {
        const n = Number(p.sizes_stock?.[s] ?? 0);
        return (
          <span key={s} className={n === 0 ? "text-sale" : ""}>
            <span className="text-mute">{s}</span> {n}
          </span>
        );
      })}
    </div>
  );
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("list"); // list | order
  const [savingOrder, setSavingOrder] = useState(false);
  const [formFor, setFormFor] = useState(undefined); // undefined = tertutup, null = produk baru, objek = edit
  const [toast, setToast] = useState("");
  const [sold, setSold] = useState({}); // { [productId]: { total, bySize } }
  const [soldError, setSoldError] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) setLoadError(error.message);
    else {
      setLoadError("");
      setProducts(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadSales = useCallback(async () => {
    const { data, error } = await supabase.rpc("admin_product_sales");
    if (error) return setSoldError(true);
    const map = {};
    for (const r of data || []) {
      const entry = map[r.product_id] || (map[r.product_id] = { total: 0, bySize: {} });
      entry.total += Number(r.units);
      entry.bySize[r.size] = Number(r.units);
    }
    setSold(map);
    setSoldError(false);
  }, []);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products;
  }, [products, search]);

  // ---- urutan tampil di toko ----
  async function persistOrder(next) {
    setSavingOrder(true);
    const { error } = await supabase.rpc("admin_reorder_products", { p_ids: next.map((p) => p.id) });
    setSavingOrder(false);
    if (error) {
      setToast("Gagal menyimpan urutan: " + error.message);
      load();
    } else {
      setToast("Urutan disimpan. Tampil di toko dalam ±1 menit.");
    }
  }

  function moveTo(from, to) {
    if (to < 0 || to >= products.length || from === to) return;
    const next = [...products];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setProducts(next);
    persistOrder(next);
  }

  async function toggleActive(p) {
    const { error } = await supabase.from("products").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return setToast("Gagal: " + error.message);
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, is_active: !p.is_active } : x)));
    setToast(p.is_active ? "Produk diarsipkan." : "Produk diaktifkan.");
  }

  async function remove(p) {
    const ok = window.confirm(
      `Hapus permanen "${p.name}"?\n\nRiwayat pesanan yang memuat produk ini tetap tersimpan. Kalau hanya ingin menyembunyikan dari katalog, pakai Arsipkan.`
    );
    if (!ok) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return setToast("Gagal menghapus: " + error.message);
    const urls = new Set([...(p.images || []), p.image_url].filter(Boolean));
    for (const u of urls) await removeProductImage(u);
    setProducts((list) => list.filter((x) => x.id !== p.id));
    setToast("Produk dihapus.");
  }

  const activeCount = products.filter((p) => p.is_active).length;
  const totalSold = Object.values(sold).reduce((n, e) => n + e.total, 0);
  const ordering = mode === "order";
  const soldText = (p) => (sold[p.id]?.total || 0) + (p.sold_offset || 0);
  const soldSizes = (p) =>
    SIZES.filter((s) => sold[p.id]?.bySize[s])
      .map((s) => `${s} ${sold[p.id].bySize[s]}`)
      .join(" · ");

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-heading text-[28px] font-bold leading-tight sm:text-[34px]">Manajemen Produk</h1>
          <p className="mt-1 text-[13px] text-mute">
            {products.length} produk · {activeCount} aktif di katalog{!soldError && ` · ${totalSold} unit terjual via website`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode(ordering ? "list" : "order")} className={`${btnSm} !py-3`} aria-pressed={ordering}>
            {ordering ? "Selesai Mengatur" : "Atur Urutan"}
          </button>
          {!ordering && (
            <button type="button" onClick={() => setFormFor(null)} className={btnPrimary}>
              <PlusIcon width={16} height={16} /> Tambah Produk
            </button>
          )}
        </div>
      </div>

      {loadError ? (
        <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-5 py-4 text-[13px] text-sale dark:border-[#7f1d1d] dark:bg-[#2a1515]">
          Produk gagal dimuat: {loadError}. Pastikan schema.sql dan semua file migration sudah dijalankan (termasuk migration-urutan-hapus.sql).
        </p>
      ) : loading ? (
        <p className="py-16 text-center text-mute">Memuat produk…</p>
      ) : ordering ? (
        /* ---------------- MODE ATUR URUTAN ---------------- */
        <div>
          <p className="mb-4 text-[13px] leading-relaxed text-mute">
            Tahan ikon titik-titik lalu geser untuk mengubah urutan, atau pakai tombol ▲ ▼. Urutan ini dipakai di toko: produk nomor 1 tampil sebagai kartu
            besar di beranda. Produk arsip tidak tampil di toko, tapi tetap ada di daftar ini.
            {savingOrder && <strong className="ml-2 text-ink">Menyimpan…</strong>}
          </p>
          {products.length === 0 ? (
            <div className={`${cardClass} py-16 text-center text-mute`}>Belum ada produk.</div>
          ) : (
            <SortableList
              className={`${cardClass} divide-y divide-line overflow-hidden`}
              items={products}
              getKey={productKey}
              onChange={setProducts}
              onEnd={persistOrder}
              renderItem={(p, i, { liProps, handleProps, dragging }) => (
                <li
                  key={p.id}
                  {...liProps}
                  className={`flex items-center gap-2.5 px-3 py-3 transition-opacity sm:gap-3 sm:px-4 ${dragging ? "opacity-40" : ""} ${p.is_active ? "" : "opacity-60"}`}
                >
                  <button {...handleProps} disabled={savingOrder} className={`${iconBtn} text-mute`}>
                    <GripIcon />
                  </button>
                  <span className="w-6 shrink-0 text-center text-[13px] font-bold tabular-nums text-soft">{i + 1}</span>
                  <Thumb src={p.image_url} className="h-14 w-11" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">{p.name}</p>
                    <p className="truncate text-[11px] text-mute">
                      {formatRupiah(p.price)}
                      {!p.is_active && " · Arsip"}
                      {isSoldOut(p.sizes_stock) && " · Habis"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button type="button" onClick={() => moveTo(i, i - 1)} disabled={i === 0 || savingOrder} aria-label={`Naikkan ${p.name}`} className={iconBtn}>
                      ▲
                    </button>
                    <button type="button" onClick={() => moveTo(i, i + 1)} disabled={i === products.length - 1 || savingOrder} aria-label={`Turunkan ${p.name}`} className={iconBtn}>
                      ▼
                    </button>
                    <button type="button" onClick={() => moveTo(i, 0)} disabled={i === 0 || savingOrder} className={`${btnSm} hidden h-10 md:inline-flex`}>
                      Ke paling atas
                    </button>
                  </div>
                </li>
              )}
            />
          )}
        </div>
      ) : (
        /* ---------------- MODE DAFTAR ---------------- */
        <>
          <div className="relative mb-5 w-full sm:max-w-sm">
            <input className={`${inputClass} pr-10`} placeholder="Cari nama produk…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari produk" />
            <SearchIcon className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-soft" width={18} height={18} />
          </div>

          {shown.length === 0 ? (
            <div className={`${cardClass} py-16 text-center text-mute`}>
              {products.length === 0 ? "Belum ada produk. Klik “Tambah Produk” untuk memulai." : "Tidak ada produk yang cocok."}
            </div>
          ) : (
            <>
              {/* Tablet & PC: tabel */}
              <div className={`${cardClass} hidden overflow-x-auto md:block`}>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">
                      <th className="px-5 py-4">Produk</th>
                      <th className="px-4 py-4">Harga</th>
                      <th className="px-4 py-4">Stok</th>
                      <th className="px-4 py-4">Terjual</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-5 py-4">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((p) => (
                      <tr key={p.id} className="border-b border-line last:border-b-0 hover:bg-subtle">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <Thumb src={p.image_url} />
                            <div className="min-w-[110px]">
                              <p className="text-[14px] font-semibold">{p.name}</p>
                              <p className="text-[12px] text-mute">
                                {p.category || "Tanpa kategori"}
                                {p.tag ? ` · ${p.tag}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 tabular-nums">
                          <p className="text-[14px] font-bold">{formatRupiah(p.price)}</p>
                          {p.compare_price > p.price && <p className="text-[12px] text-sale line-through">{formatRupiah(p.compare_price)}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <Stock p={p} />
                          {isSoldOut(p.sizes_stock) && <p className="mt-1 text-[11px] font-semibold uppercase text-sale">Habis</p>}
                        </td>
                        <td className="px-4 py-4">
                          {soldError ? (
                            <span className="text-soft">—</span>
                          ) : (
                            <>
                              <p className="whitespace-nowrap text-[14px] font-bold tabular-nums">
                                {soldText(p)} <span className="text-[12px] font-normal text-mute">pcs</span>
                                {p.sold_offset > 0 && <span className="ml-1 text-[11px] font-normal text-mute">(+{p.sold_offset} luar website)</span>}
                              </p>
                              {sold[p.id] && <p className="whitespace-nowrap text-[11px] text-mute">{soldSizes(p)}</p>}
                            </>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge active={p.is_active} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex gap-2">
                            <button type="button" className={btnSm} onClick={() => setFormFor(p)}>Edit</button>
                            <button type="button" className={btnSm} onClick={() => toggleActive(p)}>
                              {p.is_active ? "Arsipkan" : "Aktifkan"}
                            </button>
                            <button type="button" className={`${btnSm} !border-sale/50 !text-sale hover:!bg-sale hover:!text-white`} onClick={() => remove(p)}>
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* HP: kartu */}
              <ul className="space-y-3 md:hidden">
                {shown.map((p) => (
                  <li key={p.id} className={`${cardClass} p-4`}>
                    <div className="flex gap-3">
                      <Thumb src={p.image_url} className="h-24 w-[72px]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[14px] font-semibold leading-snug">{p.name}</p>
                          <StatusBadge active={p.is_active} />
                        </div>
                        <p className="text-[12px] text-mute">
                          {p.category || "Tanpa kategori"}
                          {p.tag ? ` · ${p.tag}` : ""}
                        </p>
                        <p className="mt-1.5 text-[15px] font-bold tabular-nums">
                          {formatRupiah(p.price)}
                          {p.compare_price > p.price && <span className="ml-2 text-[12px] font-normal text-sale line-through">{formatRupiah(p.compare_price)}</span>}
                        </p>
                      </div>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-[12px]">
                      <div>
                        <dt className="mb-0.5 font-semibold uppercase tracking-[0.06em] text-mute">Stok</dt>
                        <dd>
                          <Stock p={p} />
                          {isSoldOut(p.sizes_stock) && <p className="mt-0.5 text-[11px] font-semibold uppercase text-sale">Habis</p>}
                        </dd>
                      </div>
                      <div>
                        <dt className="mb-0.5 font-semibold uppercase tracking-[0.06em] text-mute">Terjual</dt>
                        <dd className="text-[13px] tabular-nums">
                          {soldError ? (
                            "—"
                          ) : (
                            <>
                              <strong>{soldText(p)}</strong> pcs
                              {p.sold_offset > 0 && <span className="block text-[11px] text-mute">+{p.sold_offset} luar website</span>}
                            </>
                          )}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <button type="button" className={btnSm} onClick={() => setFormFor(p)}>Edit</button>
                      <button type="button" className={btnSm} onClick={() => toggleActive(p)}>
                        {p.is_active ? "Arsipkan" : "Aktifkan"}
                      </button>
                      <button type="button" className={`${btnSm} !border-sale/50 !text-sale hover:!bg-sale hover:!text-white`} onClick={() => remove(p)}>
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="mt-5 text-xs leading-relaxed text-mute">
            Perubahan tampil di katalog publik dalam ±1 menit. “Terjual” dihitung dari pesanan yang sudah dibayar (Dibayar, Dikirim, Selesai).
          </p>
          {soldError && (
            <p className="mt-2 text-xs text-sale">
              Data terjual belum tersedia. Jalankan <strong>migration-sold.sql</strong> di Supabase SQL Editor.
            </p>
          )}
        </>
      )}

      {formFor !== undefined && (
        <ProductForm
          key={formFor?.id ?? "new"}
          product={formFor}
          sold={formFor && !soldError ? sold[formFor.id] || { total: 0, bySize: {} } : undefined}
          onClose={() => setFormFor(undefined)}
          onSaved={(msg) => {
            setFormFor(undefined);
            setToast(msg);
            load();
          }}
        />
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-4 right-4 z-[700] rounded-lg bg-ink px-6 py-3.5 text-center text-[13px] font-medium text-inkfg shadow-card sm:left-auto sm:right-6 sm:text-left">
          {toast}
        </div>
      )}
    </>
  );
}
