"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// HP/tablet: isi nama & WhatsApp saja, lalu lanjut ke halaman checkout asli (data terisi otomatis).
export default function QuickCheckout({ onClose }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [err, setErr] = useState("");

  function go(e) {
    e.preventDefault();
    if (name.trim().length < 2) return setErr("Isi nama lengkap.");
    if (!/^(\+?62|0)8\d{7,12}$/.test(wa.replace(/[\s-]/g, ""))) return setErr("Nomor WhatsApp tidak valid (contoh: 081234567890).");
    try {
      sessionStorage.setItem("checkout:prefill", JSON.stringify({ name: name.trim(), whatsapp: wa.trim() }));
    } catch {}
    router.push("/lanjut-9x4k");
  }

  const input = "mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2.5";
  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 landscape:items-center landscape:justify-end landscape:bg-transparent landscape:pr-3" onClick={onClose}>
      <form onSubmit={go} onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl bg-[#f6f6f6] p-5 text-ink shadow-2xl landscape:max-w-[360px] landscape:rounded-3xl [@media(max-height:520px)]:p-3">
        <div className="mb-3 flex items-start justify-between">
          <h2 className="font-heading text-[22px] font-medium uppercase leading-tight [@media(max-height:520px)]:text-[17px]">Checkout<br />ke dunia nyata</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-soft">✕</button>
        </div>
        <label className="block text-[12px] font-semibold uppercase tracking-wide">Nama lengkap
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" className={input} />
        </label>
        <label className="mt-3 block text-[12px] font-semibold uppercase tracking-wide">Nomor WhatsApp aktif
          <input value={wa} onChange={(e) => setWa(e.target.value)} maxLength={20} inputMode="tel" autoComplete="tel" placeholder="081234567890" className={input} />
        </label>
        {err && <p className="mt-2 text-[13px] text-sale">{err}</p>}
        <button type="submit" className="mt-4 w-full rounded-lg bg-black py-3 text-[13px] font-semibold uppercase tracking-wide text-white">Lanjut ke checkout</button>
        <button type="button" onClick={onClose} className="mt-3 block w-full text-center text-sm font-semibold uppercase tracking-wide underline">Kembali bermain</button>
      </form>
    </div>
  );
}
