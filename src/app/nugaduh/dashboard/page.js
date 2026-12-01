"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatCompactRupiah, formatRupiah } from "@/lib/format";
import BarChart from "@/components/admin/BarChart";
import WorkflowCard from "@/components/admin/WorkflowCard";
import { btnSm, cardClass } from "@/components/admin/ui";

const RANGES = [6, 12];

function parseMonth(key) {
  const [y, m] = key.split("-").map(Number);
  const date = new Date(y, m - 1, 1);
  return {
    key,
    label: date.toLocaleDateString("id-ID", { month: "short" }),
    fullLabel: date.toLocaleDateString("id-ID", { month: "long", year: "numeric" }),
  };
}

function delta(cur, prev) {
  if (prev === undefined) return null;
  if (prev === 0) return cur === 0 ? null : { text: "Baru bulan ini", up: true };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { text: `${pct > 0 ? "+" : ""}${pct}% dari bulan lalu`, up: pct >= 0 };
}

function StatCard({ label, value, change }) {
  return (
    <div className={`${cardClass} min-w-0 p-4 sm:p-5`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-soft">{label}</p>
      <p className="mt-2 break-words font-heading text-[26px] font-bold leading-tight tabular-nums sm:text-[30px]">{value}</p>
      {change && (
        <p className={`mt-1 text-[12px] ${change.up ? "text-[#2E7D32] dark:text-[#6fcf7a]" : "text-sale"}`}>
          <span aria-hidden="true">{change.up ? "▲" : "▼"}</span> {change.text}
        </p>
      )}
    </div>
  );
}

function SectionLabel({ children }) {
  return <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.08em]">{children}</h2>;
}

function ChartCard({ title, children }) {
  return (
    <section className={`${cardClass} min-w-0 p-4 sm:p-6`}>
      <h2 className="mb-6 text-xs font-bold uppercase tracking-[0.12em]">{title}</h2>
      {children}
    </section>
  );
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState(12);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: rpcError } = await supabase.rpc("admin_sales_summary", { p_months: range });
    if (rpcError) setError(rpcError.message);
    else {
      setError("");
      setSummary(data);
    }
    setLoading(false);
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(
    () => (summary?.months || []).map((m, i, arr) => ({ ...m, ...parseMonth(m.month), current: i === arr.length - 1 })),
    [summary]
  );
  const cur = rows[rows.length - 1];
  const prev = rows.length > 1 ? rows[rows.length - 2] : undefined;
  const hasSales = rows.some((r) => r.orders > 0);
  const pending = summary?.pending || {};

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight sm:text-[34px]">Dashboard</h1>
          <p className="mt-1 text-[13px] text-mute">Ringkasan penjualan dan pesanan toko.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex" role="group" aria-label="Rentang waktu">
            {RANGES.map((r, i) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={`border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] transition-colors ${i === 0 ? "rounded-l-md" : "-ml-px rounded-r-md"} ${
                  range === r ? "border-ink bg-ink text-inkfg" : "border-line bg-surface hover:border-ink"
                }`}
              >
                {r} bulan
              </button>
            ))}
          </div>
          <button type="button" onClick={load} className={btnSm}>
            Muat Ulang
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-5 py-4 text-[13px] text-sale dark:border-[#7f1d1d] dark:bg-[#2a1515]">
          Dashboard gagal dimuat: {error}. Pastikan <strong>migration-dashboard.sql</strong> sudah dijalankan di Supabase.
        </p>
      ) : loading && !summary ? (
        <p className="py-20 text-center text-mute">Memuat dashboard…</p>
      ) : (
        <div className={`space-y-9 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <section>
            <SectionLabel>Alur kerja hari ini</SectionLabel>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              <WorkflowCard label="Perlu Diverifikasi" value={pending.waiting_verification || 0} art="verify" href="/nugaduh/pesanan?status=waiting_verification" highlight />
              <WorkflowCard label="Perlu Dikirim" value={pending.paid || 0} art="truck" href="/nugaduh/pesanan?status=paid" highlight />
              <WorkflowCard label="Sedang Dikirim" value={pending.shipped || 0} art="scooter" href="/nugaduh/pesanan?status=shipped" />
              <WorkflowCard label="Menunggu Pembayaran" value={pending.waiting_payment || 0} art="wait" href="/nugaduh/pesanan?status=waiting_payment" />
            </div>
          </section>

          {cur && (
            <section>
              <SectionLabel>Bulan ini · {cur.fullLabel}</SectionLabel>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard label="Penjualan" value={formatRupiah(cur.revenue)} change={delta(cur.revenue, prev?.revenue)} />
                <StatCard label="Jumlah Pesanan" value={cur.orders} change={delta(cur.orders, prev?.orders)} />
                <StatCard label="Unit Terjual" value={cur.units} change={delta(cur.units, prev?.units)} />
                <StatCard label="Rata-rata per Pesanan" value={formatRupiah(cur.orders ? Math.round(cur.revenue / cur.orders) : 0)} />
              </div>
            </section>
          )}

          {!hasSales ? (
            <div className={`${cardClass} py-16 text-center text-mute`}>
              Belum ada penjualan terverifikasi pada rentang ini. Grafik muncul setelah ada pesanan yang pembayarannya diverifikasi.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ChartCard title="Penjualan per Bulan">
                  <BarChart
                    data={rows.map((r) => ({ key: r.key, label: r.label, fullLabel: r.fullLabel, value: r.revenue, current: r.current }))}
                    formatValue={formatRupiah}
                    formatAxis={formatCompactRupiah}
                    ariaLabel={`Grafik penjualan ${rows.length} bulan terakhir. Bulan ini ${formatRupiah(cur.revenue)}.`}
                  />
                </ChartCard>
                <ChartCard title="Jumlah Pesanan per Bulan">
                  <BarChart
                    data={rows.map((r) => ({ key: r.key, label: r.label, fullLabel: r.fullLabel, value: r.orders, current: r.current }))}
                    formatValue={(v) => `${v} pesanan`}
                    formatAxis={(v) => String(Math.round(v))}
                    ariaLabel={`Grafik jumlah pesanan ${rows.length} bulan terakhir. Bulan ini ${cur.orders} pesanan.`}
                  />
                </ChartCard>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px]">
                <section className={`${cardClass} min-w-0 overflow-x-auto`}>
                  <h2 className="border-b border-line px-5 py-4 text-xs font-bold uppercase tracking-[0.12em] sm:px-6">Rincian per Bulan</h2>
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-line text-[11px] font-bold uppercase tracking-[0.1em] text-soft">
                        <th className="px-5 py-3 sm:px-6">Bulan</th>
                        <th className="px-3 py-3 text-right">Pesanan</th>
                        <th className="px-3 py-3 text-right">Unit</th>
                        <th className="px-5 py-3 text-right sm:px-6">Penjualan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...rows].reverse().map((r) => (
                        <tr key={r.key} className="border-b border-line last:border-b-0">
                          <td className="whitespace-nowrap px-5 py-3 font-medium sm:px-6">{r.fullLabel}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{r.orders}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{r.units}</td>
                          <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums sm:px-6">{formatRupiah(r.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section className={`${cardClass} min-w-0`}>
                  <h2 className="border-b border-line px-5 py-4 text-xs font-bold uppercase tracking-[0.12em] sm:px-6">Produk Terlaris</h2>
                  {(summary.top_products || []).length === 0 ? (
                    <p className="px-6 py-8 text-[13px] text-soft">Belum ada data.</p>
                  ) : (
                    <ol className="divide-y divide-line">
                      {summary.top_products.map((p, i) => (
                        <li key={p.product_name} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                          <span className="w-5 text-[13px] font-bold text-soft">{i + 1}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold">{p.product_name}</span>
                            <span className="text-[12px] text-soft">{p.units} terjual</span>
                          </span>
                          <span className="shrink-0 text-[13px] font-semibold tabular-nums">{formatRupiah(p.revenue)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>
            </>
          )}

          <p className="text-[12px] leading-relaxed text-soft">
            Penjualan dihitung dari pesanan berstatus Dibayar, Dikirim, dan Selesai, berdasarkan tanggal pesanan dibuat. Nilainya jumlah harga produk saja
            (tanpa ongkir dan kode unik). Pesanan yang belum dibayar atau dibatalkan tidak dihitung.
          </p>
        </div>
      )}
    </>
  );
}
