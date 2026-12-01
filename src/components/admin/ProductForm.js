"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { CATEGORIES, SIZES } from "@/lib/config";
import { slugify } from "@/lib/slug";
import { removeProductImage, uploadProductImage, validateImage } from "@/lib/upload";
import { imageFitProps, isDefaultFit } from "@/lib/imageFit";
import { btnPrimary, btnSm, inputClass, labelClass } from "./ui";
import SortableList, { GripIcon } from "./SortableList";

const MAX_PHOTOS = 8;

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  category: "",
  tag: "",
  price: "",
  comparePrice: "",
  weight: "300",
  soldOffset: "0",
  showSold: true,
  stock: Object.fromEntries(SIZES.map((s) => [s, "0"])),
  isActive: true,
};

function fromProduct(p) {
  return {
    name: p.name,
    slug: p.slug,
    description: p.description || "",
    category: p.category || "",
    tag: p.tag || "",
    price: String(p.price),
    comparePrice: p.compare_price ? String(p.compare_price) : "",
    weight: String(p.weight ?? 300),
    soldOffset: String(p.sold_offset ?? 0),
    showSold: p.show_sold ?? true,
    stock: Object.fromEntries(SIZES.map((s) => [s, String(p.sizes_stock?.[s] ?? 0)])),
    isActive: p.is_active,
  };
}

// Semua foto produk yang tersimpan (urutan tampil). Produk lama hanya punya image_url.
function originalUrls(p) {
  if (!p) return [];
  if (p.images?.length) return p.images;
  return p.image_url ? [p.image_url] : [];
}

// Pengaturan tampilan foto (fit/pos) yang tersimpan untuk sebuah URL
function fitOf(product, url) {
  const s = product?.image_settings?.[url];
  return { fit: s?.fit === "contain" ? "contain" : "cover", pos: ["top", "bottom"].includes(s?.pos) ? s.pos : "center" };
}

const isInt = (v) => v !== "" && Number.isInteger(Number(v));

function validate(f) {
  if (!f.name.trim()) return "Nama produk wajib diisi.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) return "Slug hanya boleh huruf kecil, angka, dan tanda hubung (contoh: kemeja-linen).";
  if (!isInt(f.price) || Number(f.price) < 0) return "Harga jual harus berupa angka bulat (tanpa titik atau koma).";
  if (f.comparePrice !== "" && (!isInt(f.comparePrice) || Number(f.comparePrice) <= Number(f.price)))
    return "Harga coret harus lebih besar dari harga jual, atau kosongkan.";
  if (!isInt(f.weight) || Number(f.weight) < 1) return "Berat harus berupa angka gram minimal 1.";
  if (!isInt(f.soldOffset) || Number(f.soldOffset) < 0 || Number(f.soldOffset) > 1000000)
    return "Penjualan di luar website harus angka bulat 0 atau lebih.";
  for (const s of SIZES) {
    if (!isInt(f.stock[s]) || Number(f.stock[s]) < 0) return `Stok ukuran ${s} harus angka bulat 0 atau lebih.`;
  }
  return null;
}

let photoSeq = 0;
const photoKey = (p) => p.id;

export default function ProductForm({ product, sold, onClose, onSaved }) {
  const editing = Boolean(product);
  const [form, setForm] = useState(() => (product ? fromProduct(product) : emptyForm));
  const [slugTouched, setSlugTouched] = useState(editing);
  // photos: [{ id, url?, file?, preview }]  -- url = sudah tersimpan, file = baru dipilih
  const [photos, setPhotos] = useState(() =>
    originalUrls(product).map((url) => ({ id: `p${++photoSeq}`, url, preview: url, ...fitOf(product, url) }))
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState("");
  const [selected, setSelected] = useState(0);
  const objectUrls = useRef([]);

  useEffect(
    () => () => {
      objectUrls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    []
  );

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const sel = Math.min(selected, photos.length - 1);
  const cur = photos[sel];
  const webSold = editing && sold ? sold.total : 0;
  const shownSold = webSold + (isInt(form.soldOffset) ? Number(form.soldOffset) : 0);

  function onNameChange(e) {
    const name = e.target.value;
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
  }

  function addFiles(e) {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;

    const room = MAX_PHOTOS - photos.length;
    const valid = [];
    let rejected = 0;
    for (const f of picked) {
      if (validateImage(f)) rejected++;
      else valid.push(f);
    }
    const accepted = valid.slice(0, Math.max(room, 0));
    const skippedForLimit = valid.length - accepted.length;

    const added = accepted.map((file) => {
      const preview = URL.createObjectURL(file);
      objectUrls.current.push(preview);
      return { id: `p${++photoSeq}`, file, preview, fit: "cover", pos: "center" };
    });
    setPhotos((list) => [...list, ...added]);

    if (rejected) setError(`${rejected} file dilewati: format harus JPG, PNG, atau WebP.`);
    else if (skippedForLimit) setError(`Maksimal ${MAX_PHOTOS} foto per produk. ${skippedForLimit} foto tidak ditambahkan.`);
    else setError("");
  }

  const move = (i, dir) =>
    setPhotos((list) => {
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const removePhoto = (i) => setPhotos((list) => list.filter((_, idx) => idx !== i));
  const updatePhoto = (i, patch) => setPhotos((list) => list.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate(form);
    if (problem) return setError(problem);

    setError("");
    setSaving(true);
    const uploadedNow = [];
    let saved = false;
    try {
      // 1. unggah foto baru berurutan, susun daftar URL final sesuai urutan di layar
      const finalUrls = [];
      const imageSettings = {};
      let n = 0;
      const newCount = photos.filter((p) => p.file).length;
      for (const p of photos) {
        let url = p.url;
        if (!url) {
          n += 1;
          setProgress(`Mengunggah foto ${n} dari ${newCount}…`);
          const up = await uploadProductImage(p.file);
          uploadedNow.push(up.url);
          url = up.url;
        }
        finalUrls.push(url);
        if (!isDefaultFit(p)) imageSettings[url] = { fit: p.fit, pos: p.pos };
      }
      setProgress("");

      // 2. simpan data produk
      const payload = {
        name: form.name.trim(),
        slug: form.slug,
        description: form.description.trim() || null,
        category: form.category || null,
        tag: form.tag || null,
        price: Number(form.price),
        compare_price: form.comparePrice === "" ? null : Number(form.comparePrice),
        weight: Number(form.weight),
        sold_offset: Number(form.soldOffset),
        show_sold: form.showSold,
        sizes_stock: Object.fromEntries(SIZES.map((s) => [s, Number(form.stock[s])])),
        is_active: form.isActive,
        images: finalUrls,
        image_settings: imageSettings,
        image_url: finalUrls[0] || null, // foto utama
      };

      const query = editing
        ? supabase.from("products").update(payload).eq("id", product.id)
        : supabase.from("products").insert(payload);
      const { error: dbError } = await query;
      if (dbError) throw dbError;
      saved = true;

      // 3. hapus dari Storage foto lama yang sudah dibuang
      for (const url of originalUrls(product)) {
        if (!finalUrls.includes(url)) await removeProductImage(url);
      }
      onSaved(editing ? "Produk diperbarui." : "Produk ditambahkan.");
    } catch (err) {
      if (!saved) for (const url of uploadedNow) await removeProductImage(url); // batalkan upload yatim
      setError(
        err?.code === "23505"
          ? "Slug sudah dipakai produk lain. Ganti slug-nya."
          : err?.message || "Gagal menyimpan produk."
      );
    } finally {
      setSaving(false);
      setProgress("");
    }
  }

  return (
    <div className="fixed inset-0 z-[500] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={() => !saving && onClose()} aria-hidden="true" />

      <aside className="relative flex h-full w-full max-w-[560px] flex-col overflow-hidden bg-surface shadow-card sm:rounded-l-2xl" role="dialog" aria-modal="true" aria-label={editing ? "Edit produk" : "Tambah produk"}>
        <div className="flex items-center justify-between border-b border-line px-7 py-5">
          <h2 className="text-base font-extrabold">{editing ? "Edit Produk" : "Tambah Produk"}</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Tutup" className="px-2 text-2xl leading-none text-soft">
            ×
          </button>
        </div>

        <form id="product-form" onSubmit={handleSubmit} noValidate className="flex-1 space-y-6 overflow-y-auto px-7 py-6">
          {/* Foto */}
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className={`${labelClass} !mb-0`}>Foto Produk</span>
              <span className="text-[11px] text-soft">
                {photos.length}/{MAX_PHOTOS}
              </span>
            </div>

            <SortableList
              className="grid grid-cols-3 gap-3 sm:grid-cols-4"
              items={photos}
              getKey={photoKey}
              onChange={setPhotos}
              renderItem={(p, i, { liProps, handleProps, dragging }) => (
                <li
                  key={p.id}
                  {...liProps}
                  className={`group relative aspect-[4/5] overflow-hidden rounded-lg border bg-wash transition-opacity ${
                    sel === i ? "border-ink ring-1 ring-ink" : "border-line"
                  } ${dragging ? "opacity-40" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(i)}
                    aria-label={`Atur tampilan foto ${i + 1}`}
                    aria-pressed={sel === i}
                    className="block h-full w-full bg-surface"
                  >
                    <img src={p.preview} alt={`Foto ${i + 1}`} className={`h-full w-full ${imageFitProps(p).className}`} style={imageFitProps(p).style} draggable={false} />
                  </button>
                  {i === 0 && (
                    <span className="pointer-events-none absolute left-0 top-0 bg-ink px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-inkfg">
                      Utama
                    </span>
                  )}
                  {p.file && (
                    <span className="pointer-events-none absolute right-8 top-0 bg-surface/90 px-1.5 py-1 text-[9px] font-semibold uppercase text-mute">Baru</span>
                  )}
                  <button {...handleProps} disabled={saving} className="absolute right-0 top-0 z-10 flex h-8 w-8 items-center justify-center bg-surface/90 text-mute hover:text-ink">
                    <GripIcon />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-surface/90 text-sm">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0 || saving} aria-label={`Geser foto ${i + 1} ke kiri`} className="h-8 flex-1 hover:bg-wash disabled:text-[#ccc]">
                      ←
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1 || saving} aria-label={`Geser foto ${i + 1} ke kanan`} className="h-8 flex-1 hover:bg-wash disabled:text-[#ccc]">
                      →
                    </button>
                    <button type="button" onClick={() => removePhoto(i)} disabled={saving} aria-label={`Hapus foto ${i + 1}`} className="h-8 flex-1 text-sale hover:bg-wash">
                      ×
                    </button>
                  </div>
                </li>
              )}
              footer={
                photos.length < MAX_PHOTOS ? (
                  <li>
                    <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center border-2 border-dashed border-line text-center text-[11px] text-soft hover:border-ink hover:text-ink">
                      <span className="text-2xl leading-none">+</span>
                      <span className="mt-1">Tambah foto</span>
                      <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={addFiles} />
                    </label>
                  </li>
                ) : null
              }
            />

            {cur && (
              <div className="mt-4 flex gap-4 border border-line p-4">
                <div className="aspect-[4/5] w-24 shrink-0 overflow-hidden border border-line bg-surface sm:w-28">
                  <img
                    src={cur.preview}
                    alt="Pratinjau tampilan di toko"
                    className={`h-full w-full ${imageFitProps(cur).className}`}
                    style={imageFitProps(cur).style}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="text-[12px] font-semibold">
                    Atur tampilan foto {sel + 1}
                    {sel === 0 ? " (utama)" : ""}
                  </p>
                  <div>
                    <span className="mb-1 block text-[11px] text-mute">Tampilan</span>
                    <div className="flex flex-wrap gap-2">
                      {[["cover", "Penuh"], ["contain", "Utuh"]].map(([v, label]) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={cur.fit === v}
                          onClick={() => updatePhoto(sel, { fit: v })}
                          className={`border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] ${
                            cur.fit === v ? "border-ink bg-ink text-inkfg" : "border-line hover:border-ink"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={cur.fit === "contain" ? "opacity-40" : ""}>
                    <span className="mb-1 block text-[11px] text-mute">Fokus (mode Penuh)</span>
                    <div className="flex flex-wrap gap-2">
                      {[["top", "Atas"], ["center", "Tengah"], ["bottom", "Bawah"]].map(([v, label]) => (
                        <button
                          key={v}
                          type="button"
                          disabled={cur.fit === "contain"}
                          aria-pressed={cur.pos === v}
                          onClick={() => updatePhoto(sel, { pos: v })}
                          className={`border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] ${
                            cur.pos === v ? "border-ink bg-ink text-inkfg" : "border-line hover:border-ink"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-soft">
                    <strong>Penuh</strong>: foto memenuhi bingkai, tepinya bisa terpotong. <strong>Utuh</strong>: seluruh foto terlihat, cocok untuk
                    size chart atau tabel ukuran. Pratinjau di kiri sama dengan tampilan di toko.
                  </p>
                </div>
              </div>
            )}

            <p className="mt-2 text-[11px] leading-relaxed text-soft">
              Pilih beberapa foto sekaligus. Foto pertama (“Utama”) tampil di katalog. Tahan ikon titik-titik di pojok foto lalu geser untuk mengurutkan, atau pakai tanda panah. Foto besar
              otomatis dikecilkan. Rasio 4:5 (potret) paling pas.
            </p>
          </div>

          <div>
            <label htmlFor="pf-name" className={labelClass}>Nama Produk</label>
            <input id="pf-name" className={inputClass} value={form.name} onChange={onNameChange} placeholder="Contoh: Oversized Linen Shirt" />
          </div>

          <div>
            <label htmlFor="pf-slug" className={labelClass}>Slug (alamat URL)</label>
            <input
              id="pf-slug"
              className={inputClass}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
              }}
              placeholder="oversized-linen-shirt"
            />
            <p className="mt-1 text-[11px] text-soft">Halaman produk: /produk/{form.slug || "slug-produk"}</p>
          </div>

          <div>
            <label htmlFor="pf-desc" className={labelClass}>Deskripsi, Bahan &amp; Size Chart</label>
            <textarea
              id="pf-desc"
              rows={5}
              className={`${inputClass} resize-y`}
              value={form.description}
              onChange={set("description")}
              placeholder={"Bahan: 100% katun\nSize chart: M = LD 104 cm, P 70 cm"}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-cat" className={labelClass}>Kategori</label>
              <select id="pf-cat" className={inputClass} value={form.category} onChange={set("category")}>
                <option value="">— Tanpa kategori —</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pf-tag" className={labelClass}>Badge</label>
              <select id="pf-tag" className={inputClass} value={form.tag} onChange={set("tag")}>
                <option value="">Tanpa badge</option>
                <option value="NEW">NEW</option>
                <option value="BEST">BEST</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-price" className={labelClass}>Harga Jual (Rp)</label>
              <input id="pf-price" inputMode="numeric" className={inputClass} value={form.price} onChange={set("price")} placeholder="259000" />
            </div>
            <div>
              <label htmlFor="pf-compare" className={labelClass}>Harga Coret (Rp)</label>
              <input id="pf-compare" inputMode="numeric" className={inputClass} value={form.comparePrice} onChange={set("comparePrice")} placeholder="Opsional, mis. 625000" />
            </div>
          </div>
          <p className="-mt-3 text-[11px] text-soft">Isi harga coret untuk memunculkan badge diskon “Save xx%OFF” di katalog.</p>

          <div>
            <label htmlFor="pf-weight" className={labelClass}>Berat (gram)</label>
            <input id="pf-weight" inputMode="numeric" className={inputClass} value={form.weight} onChange={set("weight")} />
            <p className="mt-1 text-[11px] text-soft">Dipakai untuk menghitung ongkir.</p>
          </div>

          <div>
            <span className={labelClass}>Stok per Ukuran</span>
            <div className="grid grid-cols-4 gap-3">
              {SIZES.map((s) => (
                <div key={s}>
                  <label htmlFor={`pf-stock-${s}`} className="mb-1 block text-center text-xs font-semibold">{s}</label>
                  <input
                    id={`pf-stock-${s}`}
                    inputMode="numeric"
                    className={`${inputClass} text-center`}
                    value={form.stock[s]}
                    onChange={(e) => setForm((f) => ({ ...f, stock: { ...f.stock, [s]: e.target.value } }))}
                  />
                </div>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-soft">Isi 0 jika ukuran habis. Jika semua ukuran 0, produk tampil “Sold Out”.</p>
          </div>

          <div>
            <span className={labelClass}>Jumlah Terjual</span>
            <div className="space-y-3 border border-line bg-subtle p-4">
              <p className="flex justify-between text-[13px]">
                <span className="text-mute">Terjual lewat website (otomatis)</span>
                <strong className="tabular-nums">{webSold} pcs</strong>
              </p>
              <div>
                <label htmlFor="pf-offset" className="mb-1 block text-[12px] text-mute">
                  Penjualan di luar website (opsional)
                </label>
                <input id="pf-offset" inputMode="numeric" className={inputClass} value={form.soldOffset} onChange={set("soldOffset")} />
                <p className="mt-1 text-[11px] leading-relaxed text-soft">
                  Isi dengan jumlah penjualan nyata produk ini di marketplace atau toko offline sebelum dijual di website. Harus sesuai kenyataan.
                </p>
              </div>
              <p className="flex justify-between border-t border-line pt-3 text-[13px]">
                <span className="text-mute">Tampil ke pembeli</span>
                <strong className="tabular-nums">{shownSold} terjual</strong>
              </p>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-ink"
                  checked={form.showSold}
                  onChange={(e) => setForm((f) => ({ ...f, showSold: e.target.checked }))}
                />
                <span className="text-[13px]">Tampilkan jumlah terjual di toko</span>
              </label>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="h-4 w-4 accent-ink"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            <span className="text-[13px]">Tampilkan di katalog (aktif)</span>
          </label>

          {error && (
            <p role="alert" className="border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-[13px] text-sale">
              {error}
            </p>
          )}
        </form>

        <div className="flex gap-3 border-t border-line px-7 py-4">
          <button type="submit" form="product-form" disabled={saving} className={`${btnPrimary} flex-1`}>
            {saving ? progress || "Menyimpan…" : editing ? "Simpan Perubahan" : "Tambah Produk"}
          </button>
          <button type="button" onClick={onClose} disabled={saving} className={btnSm}>
            Batal
          </button>
        </div>
      </aside>
    </div>
  );
}
