"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BANK } from "@/lib/config";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { statusInfo } from "@/lib/orderStatus";
import PaymentProofUpload from "@/components/order/PaymentProofUpload";

const INVOICE = /^[A-Za-z]{2,5}-\d{4}-[A-Fa-f0-9]{8}$/;
const PHONE = /^[0-9+\s-]{9,20}$/;

// Cek status pesanan langsung di dalam game (tanpa pindah ke halaman web): nomor pesanan atau nomor WhatsApp.
export default function OrderStatusPanel({ onClose }) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [list, setList] = useState(null);
  const [detail, setDetail] = useState(null); // { order, items }

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function load(number) {
    setError("");
    setLoading(true);
    const { data, error: rpcError } = await supabase.rpc("get_order", { p_order_number: number });
    setLoading(false);
    if (rpcError) return setError("Gagal memuat pesanan. Coba lagi.");
    if (!data) return setError("Nomor pesanan tidak ditemukan. Periksa kembali penulisannya.");
    setDetail(data);
  }

  async function submit(e) {
    e.preventDefault();
    const v = value.trim();
    setError("");
    setList(null);
    if (!v) return;
    if (INVOICE.test(v)) return load(v.toUpperCase());
    if (!PHONE.test(v)) return setError("Masukkan nomor pesanan (contoh: ANN-2611-3F9A2C7D) atau nomor WhatsApp.");
    setLoading(true);
    const { data, error: rpcError } = await supabase.rpc("find_orders_by_whatsapp", { p_whatsapp: v });
    setLoading(false);
    if (rpcError) return setError("Gagal mencari pesanan. Coba lagi.");
    if (!data || data.length === 0) return setError("Tidak ada pesanan untuk nomor WhatsApp ini.");
    if (data.length === 1) return load(data[0].order_number);
    setList(data);
  }

  const input = "mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2.5";
  const btn = "w-full rounded-lg bg-black py-3 text-[13px] font-semibold uppercase tracking-wide text-white disabled:opacity-40";

  let body;
  if (detail) {
    const { order, items } = detail;
    const st = statusInfo(order.payment_status);
    const total = formatRupiah(order.total_amount);
    const ship = order.payment_status === "shipped" || order.payment_status === "completed";
    body = (
      <div className="text-[14px]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="break-all font-semibold">{order.order_number}</p>
            <p className="text-[12px] text-soft">{formatDateTime(order.created_at)}</p>
          </div>
          <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${st.cls}`}>{st.label}</span>
        </div>

        {order.payment_status === "waiting_payment" && (
          <div className="mt-3 rounded-lg bg-white p-3">
            <p className="text-[12px] text-soft">Transfer tepat sebesar nominal ini (termasuk 3 digit terakhir):</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{total.slice(0, -3)}<span className="bg-black px-1 text-white">{total.slice(-3)}</span></p>
            <p className="mt-2 text-[13px]">{BANK.name} <b className="tabular-nums">{BANK.account}</b> a.n. {BANK.holder}</p>
            <div className="mt-3 border-t border-black/10 pt-3"><PaymentProofUpload orderNumber={order.order_number} hasProof={false} onDone={() => load(order.order_number)} /></div>
          </div>
        )}
        {order.payment_status === "waiting_verification" && (
          <p className="mt-3 rounded-lg bg-white p-3 text-[13px]">Bukti transfer sudah diterima. Pembayaranmu sedang kami periksa, statusnya akan berubah setelah diverifikasi.</p>
        )}
        {order.payment_status === "paid" && <p className="mt-3 rounded-lg bg-white p-3 text-[13px]">Pembayaran sudah kami terima. Pesanan sedang disiapkan dan akan segera dikirim.</p>}
        {ship && (
          <div className="mt-3 rounded-lg bg-white p-3 text-[13px]">
            <p>Kurir: <b>{order.courier_service}</b></p>
            <p>Nomor resi: <b className="tabular-nums">{order.tracking_number || "-"}</b></p>
          </div>
        )}
        {order.payment_status === "cancelled" && <p className="mt-3 rounded-lg bg-white p-3 text-[13px]">Pesanan ini dibatalkan. Ada pertanyaan? Tanya Alwi atau hubungi kami lewat WhatsApp.</p>}

        <ul className="mt-3 divide-y divide-black/10 rounded-lg bg-white px-3">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 py-2 text-[13px]">
              <span className="min-w-0"><span className="block truncate font-medium">{i.product_name}</span><span className="text-[12px] text-soft">Ukuran {i.size} · {i.quantity} × {formatRupiah(i.price_at_purchase)}</span></span>
              <span className="shrink-0 tabular-nums">{formatRupiah(i.price_at_purchase * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex justify-between font-semibold"><span>Total</span><span className="tabular-nums">{total}</span></p>

        <div className="mt-4 flex gap-4 text-[13px] font-semibold uppercase tracking-wide">
          <button type="button" onClick={() => load(order.order_number)} className="underline">Muat ulang</button>
          <button type="button" onClick={() => { setDetail(null); setList(null); }} className="underline">Cari pesanan lain</button>
        </div>
      </div>
    );
  } else {
    body = (
      <form onSubmit={submit} noValidate>
        <label className="block text-[12px] font-semibold uppercase tracking-wide">Nomor pesanan atau nomor WhatsApp
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="ANN-2611-3F9A2C7D atau 081234567890" autoComplete="off" className={input} />
        </label>
        {error && <p role="alert" className="mt-2 text-[13px] text-sale">{error}</p>}
        <button type="submit" disabled={loading || !value.trim()} className={`${btn} mt-4`}>{loading ? "Mencari…" : "Cek pesanan"}</button>
        {list && (
          <ul className="mt-4 divide-y divide-black/10 rounded-lg bg-white">
            {list.map((o) => {
              const s = statusInfo(o.payment_status);
              return (
                <li key={o.order_number}>
                  <button type="button" onClick={() => load(o.order_number)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left">
                    <span className="min-w-0"><span className="block break-all text-[13px] font-semibold">{o.order_number}</span><span className="text-[12px] text-soft">{formatDateTime(o.created_at)} · {formatRupiah(o.total_amount)}</span></span>
                    <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-semibold uppercase ${s.cls}`}>{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </form>
    );
  }

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 landscape:items-center landscape:justify-end landscape:bg-transparent landscape:pr-3 sm:landscape:pr-[6%]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Cek pesanan" onClick={(e) => e.stopPropagation()} className="max-h-[94dvh] w-full overflow-y-auto rounded-t-3xl bg-[#f6f6f6] p-5 text-ink shadow-2xl landscape:max-w-[420px] landscape:rounded-3xl [@media(max-height:520px)]:p-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-[22px] font-medium uppercase [@media(max-height:520px)]:text-[17px]">Cek pesanan</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-soft hover:bg-black/5">✕</button>
        </div>
        {body}
        <button type="button" onClick={onClose} className="mt-5 block w-full text-center text-sm font-semibold uppercase tracking-wide underline">Kembali bermain</button>
      </div>
    </div>
  );
}
