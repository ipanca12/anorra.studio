"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { removeFromBucket, uploadToBucket, validateImage } from "@/lib/upload";
import { btnSm } from "./ui";
import SortableList, { GripIcon } from "./SortableList";

const BUCKET = "product-images";
const photoKey = (p) => p.id;

const SECTIONS = [
  {
    key: "featured",
    title: "Foto Utama",
    hint: "Maksimal 2 foto. Tampil besar di bawah daftar produk; foto pertama lebih lebar, foto kedua tinggi.",
    max: 2,
  },
  {
    key: "lookbook",
    title: "Lookbook",
    hint: "Maksimal 6 foto. Tampil 3 kolom di bawah judul LOOKBOOK; lebih dari 3 foto bisa digeser dengan tombol panah.",
    max: 6,
  },
];

export default function PhotoManager() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null); // { type, text }

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("lookbook_photos")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) setLoadError(error.message);
    else {
      setLoadError("");
      setPhotos(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const inSection = (key) =>
    photos.filter((p) => p.section === key).sort((a, b) => a.sort_order - b.sort_order || String(a.created_at).localeCompare(String(b.created_at)));

  // urutan baru -> tampilan langsung berubah (belum disimpan)
  const reorderLocal = (sectionKey, next) =>
    setPhotos((list) => [...list.filter((p) => p.section !== sectionKey), ...next.map((p, n) => ({ ...p, sort_order: n }))]);

  async function persistOrder(sectionKey, next) {
    setBusy(sectionKey);
    const results = await Promise.all(next.map((p, n) => supabase.from("lookbook_photos").update({ sort_order: n }).eq("id", p.id)));
    const failed = results.find((r) => r.error);
    if (failed) setMessage({ type: "error", text: failed.error.message });
    setBusy(null);
    await load();
  }

  async function upload(section, fileList) {
    const current = inSection(section.key);
    const room = section.max - current.length;
    const picked = Array.from(fileList || []);
    if (picked.length === 0) return;
    if (room <= 0) return setMessage({ type: "error", text: `${section.title} sudah penuh (maks. ${section.max} foto).` });

    const valid = picked.filter((f) => !validateImage(f));
    const rejected = picked.length - valid.length;
    const files = valid.slice(0, room);

    setBusy(section.key);
    setMessage(null);
    let order = current.length ? Math.max(...current.map((p) => p.sort_order)) + 1 : 0;
    let added = 0;
    try {
      for (const file of files) {
        const up = await uploadToBucket(BUCKET, file, "lookbook");
        const { error } = await supabase.from("lookbook_photos").insert({ section: section.key, image_url: up.url, sort_order: order++ });
        if (error) {
          await removeFromBucket(BUCKET, up.url);
          throw error;
        }
        added++;
      }
      const notes = [];
      if (rejected) notes.push(`${rejected} file dilewati (format harus JPG, PNG, atau WebP)`);
      if (valid.length > files.length) notes.push(`${valid.length - files.length} foto tidak ditambahkan karena melebihi batas`);
      setMessage({ type: "ok", text: `${added} foto ditambahkan.${notes.length ? " " + notes.join("; ") + "." : ""}` });
    } catch (e) {
      setMessage({ type: "error", text: e?.message || "Gagal mengunggah foto." });
    } finally {
      setBusy(null);
      await load();
    }
  }

  function move(section, index, dir) {
    const list = [...inSection(section.key)];
    const j = index + dir;
    if (j < 0 || j >= list.length) return;
    [list[index], list[j]] = [list[j], list[index]];
    reorderLocal(section.key, list);
    persistOrder(section.key, list);
  }

  async function remove(photo) {
    if (!window.confirm("Hapus foto ini dari beranda?")) return;
    setBusy(photo.section);
    const { error } = await supabase.from("lookbook_photos").delete().eq("id", photo.id);
    if (error) setMessage({ type: "error", text: error.message });
    else {
      await removeFromBucket(BUCKET, photo.image_url); // foto bawaan (/lookbook/…) bukan di Storage, jadi dilewati
      setMessage({ type: "ok", text: "Foto dihapus." });
    }
    setBusy(null);
    await load();
  }

  async function saveAlt(photo, value) {
    const alt = value.trim() || null;
    if (alt === (photo.alt || null)) return;
    const { error } = await supabase.from("lookbook_photos").update({ alt }).eq("id", photo.id);
    if (error) setMessage({ type: "error", text: error.message });
    else setPhotos((list) => list.map((p) => (p.id === photo.id ? { ...p, alt } : p)));
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="font-heading text-[28px] font-bold leading-tight sm:text-[34px]">Foto Model</h1>
        <p className="mt-1 text-[13px] text-mute">Atur foto model yang tampil di beranda toko. Perubahan tampil dalam ±1 menit.</p>
      </div>

      {message && (
        <p
          role={message.type === "error" ? "alert" : "status"}
          className={`mb-6 border px-4 py-3 text-[13px] ${
            message.type === "error" ? "border-[#FCA5A5] bg-[#FEF2F2] text-sale dark:border-[#7f1d1d] dark:bg-[#2a1515]" : "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] dark:border-[#14532d] dark:bg-[#10281a] dark:text-[#86efac]"
          }`}
        >
          {message.text}
        </p>
      )}

      {loadError ? (
        <p className="border border-[#FCA5A5] bg-[#FEF2F2] px-5 py-4 text-[13px] text-sale">
          Foto gagal dimuat: {loadError}. Pastikan <strong>migration-foto-model.sql</strong> sudah dijalankan di Supabase.
        </p>
      ) : loading ? (
        <p className="py-16 text-center text-mute">Memuat foto…</p>
      ) : (
        <div className="space-y-8">
          {SECTIONS.map((section) => {
            const items = inSection(section.key);
            const full = items.length >= section.max;
            const working = busy === section.key;
            return (
              <section key={section.key} className="rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6" aria-busy={working}>
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold">
                      {section.title}{" "}
                      <span className="text-[13px] font-normal text-soft">
                        {items.length}/{section.max}
                      </span>
                    </h2>
                    <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-soft">{section.hint}</p>
                  </div>
                  <label className={`${btnSm} ${full || working ? "pointer-events-none opacity-40" : "cursor-pointer"}`}>
                    {working ? "Memproses…" : "+ Unggah Foto"}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={full || working}
                      onChange={(e) => {
                        const files = e.target.files;
                        upload(section, files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {items.length === 0 ? (
                  <p className="border border-dashed border-line py-10 text-center text-[13px] text-soft">Belum ada foto. Klik “Unggah Foto”.</p>
                ) : (
                  <SortableList
                    className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
                    items={items}
                    getKey={photoKey}
                    onChange={(next) => reorderLocal(section.key, next)}
                    onEnd={(next) => persistOrder(section.key, next)}
                    renderItem={(p, i, { liProps, handleProps, dragging }) => (
                      <li key={p.id} {...liProps} className={dragging ? "opacity-40" : ""}>
                        <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-line bg-wash">
                          <img src={p.image_url} alt={p.alt || `Foto ${i + 1}`} className="h-full w-full object-cover" draggable={false} />
                          <span className="pointer-events-none absolute left-0 top-0 bg-ink px-2 py-1 text-[10px] font-semibold text-inkfg">{i + 1}</span>
                          <button {...handleProps} disabled={working} className="absolute right-0 top-0 z-10 flex h-9 w-9 items-center justify-center bg-surface/90 text-mute hover:text-ink">
                            <GripIcon />
                          </button>
                          <div className="absolute inset-x-0 bottom-0 flex bg-surface/90 text-sm">
                            <button type="button" onClick={() => move(section, i, -1)} disabled={i === 0 || working} aria-label={`Geser foto ${i + 1} ke depan`} className="h-9 flex-1 hover:bg-wash disabled:text-[#ccc]">
                              ←
                            </button>
                            <button type="button" onClick={() => move(section, i, 1)} disabled={i === items.length - 1 || working} aria-label={`Geser foto ${i + 1} ke belakang`} className="h-9 flex-1 hover:bg-wash disabled:text-[#ccc]">
                              →
                            </button>
                            <button type="button" onClick={() => remove(p)} disabled={working} aria-label={`Hapus foto ${i + 1}`} className="h-9 flex-1 text-sale hover:bg-wash">
                              ×
                            </button>
                          </div>
                        </div>
                        <input
                          defaultValue={p.alt || ""}
                          onBlur={(e) => saveAlt(p, e.target.value)}
                          placeholder="Deskripsi foto (opsional)"
                          aria-label={`Deskripsi foto ${i + 1}`}
                          className="mt-2 w-full border border-line bg-surface px-2.5 py-2 text-[12px] outline-none focus:border-ink"
                        />
                      </li>
                    )}
                  />
                )}
              </section>
            );
          })}
        </div>
      )}

      <p className="mt-6 text-xs leading-relaxed text-soft">
        Tahan ikon titik-titik di pojok foto lalu geser untuk mengurutkan (atau pakai tanda panah). Rasio foto potret (sekitar 2:3) paling pas. Foto besar
        otomatis dikecilkan saat diunggah.
      </p>
    </>
  );
}
