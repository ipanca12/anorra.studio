"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { statusInfo } from "@/lib/orderStatus";
import { btnDark, fieldClass, fieldLabel } from "@/components/formStyles";

const INVOICE = /^[A-Za-z]{2,5}-\d{4}-[A-Fa-f0-9]{8}$/;
const PHONE = /^[0-9+\s-]{9,20}$/;

export default function TrackOrderForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const v = value.trim();
    setError("");
    setResults(null);
    if (!v) return;

    if (INVOICE.test(v)) {
      const number = v.toUpperCase();
      setLoading(true);
      const { data, error: rpcError } = await supabase.rpc("get_order", { p_order_number: number });
      setLoading(false);
      if (rpcError) return setError("Gagal mencari pesanan. Coba lagi.");
      if (!data) return setError("Nomor pesanan tidak ditemukan. Periksa kembali penulisannya.");
      return router.push(`/pesanan/${number}`);
    }

    if (PHONE.test(v)) {
      setLoading(true);
      const { data, error: rpcError } = await supabase.rpc("find_orders_by_whatsapp", { p_whatsapp: v });
      setLoading(false);
      if (rpcError) return setError("Gagal mencari pesanan. Coba lagi.");
      if (!data || data.length === 0) return setError("Tidak ada pesanan untuk nomor WhatsApp ini.");
      return setResults(data);
    }

    setError("Masukkan nomor pesanan (contoh: ANN-2611-3F9A2C7D) atau nomor WhatsApp.");
  }

  return (
    <div className="mx-auto max-w-xl">
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="track" className={fieldLabel}>
          Nomor Pesanan atau Nomor WhatsApp
        </label>
        <input
          id="track"
          className={fieldClass}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="ANN-2611-3F9A2C7D atau 081234567890"
          autoComplete="off"
        />
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-sale">
            {error}
          </p>
        )}
        <button type="submit" disabled={loading || !value.trim()} className={`${btnDark} mt-5 w-full`}>
          {loading ? "Mencari…" : "Cek Pesanan"}
        </button>
      </form>

      {results && (
        <ul className="mt-10 divide-y divide-line border border-line">
          {results.map((o) => {
            const s = statusInfo(o.payment_status);
            return (
              <li key={o.order_number}>
                <Link href={`/pesanan/${o.order_number}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-wash">
                  <span>
                    <span className="block text-[14px] font-semibold">{o.order_number}</span>
                    <span className="block text-[12px] text-soft">
                      {formatDateTime(o.created_at)} · {formatRupiah(o.total_amount)}
                    </span>
                  </span>
                  <span className={`shrink-0 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] ${s.cls}`}>{s.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
