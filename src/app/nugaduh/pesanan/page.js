"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { waUrl } from "@/lib/whatsapp";
import { DELETABLE_STATUSES, statusInfo } from "@/lib/orderStatus";
import { removeFromBucket } from "@/lib/upload";
import OrderDrawer from "@/components/admin/OrderDrawer";
import WorkflowCard from "@/components/admin/WorkflowCard";
import { SearchIcon, WhatsAppIcon } from "@/components/admin/AdminIcons";
import { btnSm, cardClass, inputClass } from "@/components/admin/ui";

const FILTERS = [
  ["all", "Semua"],
  ["waiting_verification", "Perlu Verifikasi"],
  ["waiting_payment", "Menunggu Bayar"],
  ["paid", "Perlu Dikirim"],
  ["shipped", "Dikirim"],
  ["completed", "Selesai"],
  ["cancelled", "Dibatalkan"],
];

const isDeletable = (o) => DELETABLE_STATUSES.includes(o.payment_status);
const pill = "inline-block whitespace-nowrap rounded-md px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.04em]";

function Phone({ number }) {
  return (
    <a href={waUrl(number)} target="_blank" rel="noopener noreferrer" aria-label={`Chat WhatsApp ${number}`} className="inline-flex items-center gap-1.5 text-[12px] text-mute hover:text-ink">
      {number}
      <WhatsAppIcon width={15} height={15} />
    </a>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [checked, setChecked] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) setLoadError(error.message);
    else {
      setLoadError("");
      setOrders(data ?? []);
      setChecked((prev) => {
        const ids = new Set((data ?? []).map((o) => o.id));
        const next = new Set([...prev].filter((id) => ids.has(id)));
        return next.size === prev.size ? prev : next;
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Link dari dashboard: /nugaduh/pesanan?status=waiting_verification
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("status");
    if (status && FILTERS.some(([key]) => key === status)) setFilter(status);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const counts = useMemo(() => {
    const c = { all: orders.length };
    for (const o of orders) c[o.payment_status] = (c[o.payment_status] || 0) + 1;
    return c;
  }, [orders]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "all" && o.payment_status !== filter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_whatsapp.includes(q.replace(/\D/g, "") || "\u0000")
      );
    });
  }, [orders, filter, search]);

  const deletableShown = shown.filter(isDeletable);
  const allChecked = deletableShown.length > 0 && deletableShown.every((o) => checked.has(o.id));
  const selected = orders.find((o) => o.id === selectedId) || null;

  function toggleOne(id) {
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setChecked((prev) => {
      const next = new Set(prev);
      if (allChecked) deletableShown.forEach((o) => next.delete(o.id));
      else deletableShown.forEach((o) => next.add(o.id));
      return next;
    });
  }

  async function deleteChecked() {
    const ids = [...checked];
    if (ids.length === 0) return;
    const ok = window.confirm(
      `Hapus permanen ${ids.length} pesanan?\n\nData pesanan beserta bukti transfer dan bukti pengirimannya akan dihapus dari database dan TIDAK bisa dikembalikan. Pesanan Selesai yang dihapus juga hilang dari laporan penjualan di Dashboard.`
    );
    if (!ok) return;

    setDeleting(true);
    const { data, error } = await supabase.rpc("admin_delete_orders", { p_ids: ids });
    if (error) {
      setDeleting(false);
      return setToast("Gagal menghapus: " + error.message);
    }
    const deletedIds = new Set(data || []);
    for (const o of orders.filter((x) => deletedIds.has(x.id))) {
      await removeFromBucket("payment-proofs", o.payment_proof_url);
      await removeFromBucket("shipping-proofs", o.shipping_proof_url);
    }
    const skipped = ids.length - deletedIds.size;
    setToast(`${deletedIds.size} pesanan dihapus.${skipped ? ` ${skipped} dilewati (status Dibayar/Dikirim tidak bisa dihapus).` : ""}`);
    setChecked(new Set());
    setDeleting(false);
    load();
  }

  const checkbox = "h-4 w-4 accent-ink disabled:opacity-30";
  const deleteHint = "Pesanan Dibayar/Dikirim tidak bisa dihapus. Batalkan atau tandai selesai dulu.";

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight sm:text-[34px]">Manajemen Pesanan</h1>
          <p className="mt-1 text-[13px] text-mute">{orders.length} pesanan</p>
        </div>
        <button type="button" onClick={load} className={btnSm}>
          Muat Ulang
        </button>
      </div>

      <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.08em]">Alur kerja hari ini</h2>
      <div className="mb-8 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <WorkflowCard label="Perlu Diverifikasi" value={counts.waiting_verification || 0} art="verify" onClick={() => setFilter("waiting_verification")} active={filter === "waiting_verification"} highlight />
        <WorkflowCard label="Perlu Dikirim" value={counts.paid || 0} art="truck" onClick={() => setFilter("paid")} active={filter === "paid"} highlight />
        <WorkflowCard label="Sedang Dikirim" value={counts.shipped || 0} art="scooter" onClick={() => setFilter("shipped")} active={filter === "shipped"} />
        <WorkflowCard label="Selesai" value={counts.completed || 0} art="box" onClick={() => setFilter("completed")} active={filter === "completed"} />
      </div>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-md border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors sm:px-3.5 ${
                filter === key ? "border-ink bg-ink text-inkfg" : "border-line bg-surface hover:border-ink"
              }`}
            >
              {label} <span className="opacity-60">{counts[key] || 0}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <input className={`${inputClass} pr-10`} placeholder="Cari no. pesanan, nama, atau WA…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari pesanan" />
          <SearchIcon className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-soft" width={18} height={18} />
        </div>
      </div>

      {checked.size > 0 && (
        <div className={`${cardClass} mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3`} role="status">
          <span className="text-[13px] font-semibold">{checked.size} pesanan dipilih</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setChecked(new Set())} className={btnSm} disabled={deleting}>
              Batal Pilih
            </button>
            <button type="button" onClick={deleteChecked} className={`${btnSm} !border-sale !text-sale`} disabled={deleting}>
              {deleting ? "Menghapus…" : `Hapus Terpilih (${checked.size})`}
            </button>
          </div>
        </div>
      )}

      {loadError ? (
        <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-5 py-4 text-[13px] text-sale dark:border-[#7f1d1d] dark:bg-[#2a1515]">
          Pesanan gagal dimuat: {loadError}. Pastikan schema.sql dan fix-permissions.sql sudah dijalankan.
        </p>
      ) : loading ? (
        <p className="py-16 text-center text-mute">Memuat pesanan…</p>
      ) : shown.length === 0 ? (
        <div className={`${cardClass} py-16 text-center text-mute`}>{orders.length === 0 ? "Belum ada pesanan masuk." : "Tidak ada pesanan yang cocok."}</div>
      ) : (
        <>
          {/* Tablet & PC: tabel */}
          <div className={`${cardClass} hidden overflow-x-auto md:block`}>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">
                  <th className="w-10 px-4 py-4">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} disabled={deletableShown.length === 0} aria-label="Pilih semua pesanan yang bisa dihapus" className={checkbox} />
                  </th>
                  <th className="px-3 py-4">Pesanan</th>
                  <th className="px-3 py-4">Pembeli</th>
                  <th className="px-3 py-4">Total</th>
                  <th className="px-3 py-4">Status</th>
                  <th className="px-4 py-4">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => {
                  const s = statusInfo(o.payment_status);
                  const needsAction = o.payment_status === "waiting_verification" || o.payment_status === "paid";
                  const deletable = isDeletable(o);
                  return (
                    <tr key={o.id} className="border-b border-line last:border-b-0 hover:bg-subtle">
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={checked.has(o.id)}
                          onChange={() => toggleOne(o.id)}
                          disabled={!deletable}
                          title={deletable ? "Pilih untuk dihapus" : deleteHint}
                          aria-label={`Pilih pesanan ${o.order_number}`}
                          className={checkbox}
                        />
                      </td>
                      <td className="px-3 py-4">
                        <p className="whitespace-nowrap text-[14px] font-semibold">{o.order_number}</p>
                        <p className="whitespace-nowrap text-[12px] text-mute">
                          {formatDateTime(o.created_at)} · {(o.order_items || []).length} item
                        </p>
                      </td>
                      <td className="px-3 py-4">
                        <p className="whitespace-nowrap text-[14px] font-semibold">{o.customer_name}</p>
                        <Phone number={o.customer_whatsapp} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-[14px] font-bold tabular-nums">{formatRupiah(o.total_amount)}</td>
                      <td className="px-3 py-4">
                        <span className={`${pill} ${s.cls}`}>{s.label}</span>
                      </td>
                      <td className="px-4 py-4">
                        <button type="button" className={`${btnSm} ${needsAction ? "!border-ink !bg-ink !text-inkfg" : ""}`} onClick={() => setSelectedId(o.id)}>
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* HP: kartu */}
          <div className="md:hidden">
            {deletableShown.length > 0 && (
              <label className="mb-3 flex items-center gap-2.5 text-[12px] text-mute">
                <input type="checkbox" checked={allChecked} onChange={toggleAll} className={checkbox} />
                Pilih semua yang bisa dihapus ({deletableShown.length})
              </label>
            )}
            <ul className="space-y-3">
              {shown.map((o) => {
                const s = statusInfo(o.payment_status);
                const needsAction = o.payment_status === "waiting_verification" || o.payment_status === "paid";
                const deletable = isDeletable(o);
                return (
                  <li key={o.id} className={`${cardClass} p-4`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked.has(o.id)}
                          onChange={() => toggleOne(o.id)}
                          disabled={!deletable}
                          title={deletable ? "Pilih untuk dihapus" : deleteHint}
                          aria-label={`Pilih pesanan ${o.order_number}`}
                          className={`${checkbox} mt-1 shrink-0`}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold">{o.order_number}</p>
                          <p className="text-[12px] text-mute">{formatDateTime(o.created_at)}</p>
                        </div>
                      </div>
                      <span className={`${pill} shrink-0 !px-2.5 !text-[10px] ${s.cls}`}>{s.label}</span>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold">{o.customer_name}</p>
                        <Phone number={o.customer_whatsapp} />
                      </div>
                      <p className="shrink-0 text-[15px] font-bold tabular-nums">{formatRupiah(o.total_amount)}</p>
                    </div>
                    <button type="button" className={`${btnSm} mt-3 w-full ${needsAction ? "!border-ink !bg-ink !text-inkfg" : ""}`} onClick={() => setSelectedId(o.id)}>
                      Detail · {(o.order_items || []).length} item
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      <p className="mt-5 text-xs leading-relaxed text-mute">
        Centang pesanan lalu klik “Hapus Terpilih” untuk menghapus riwayat secara permanen (juga dari database). Pesanan Dibayar/Dikirim tidak bisa dihapus
        langsung: batalkan atau tandai selesai dulu.
      </p>

      {selected && (
        <OrderDrawer
          key={selected.id}
          order={selected}
          onClose={() => setSelectedId(null)}
          onChanged={(msg) => {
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
