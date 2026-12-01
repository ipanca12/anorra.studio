"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { DELETABLE_STATUSES, statusInfo } from "@/lib/orderStatus";
import { removeFromBucket, uploadToBucket, validateImage } from "@/lib/upload";
import { btnPrimary, btnSm, inputClass, labelClass } from "./ui";

function waLink(number, text) {
  const n = String(number || "").replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-soft">{title}</h3>
      {children}
    </section>
  );
}

export default function OrderDrawer({ order, onClose, onChanged }) {
  const items = order.order_items || [];
  const status = statusInfo(order.payment_status);
  const subtotal = items.reduce((n, i) => n + i.price_at_purchase * i.quantity, 0);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [courier, setCourier] = useState(order.courier_service || "");
  const [tracking, setTracking] = useState("");
  const [shipFile, setShipFile] = useState(null);
  const shipPreview = useMemo(() => (shipFile ? URL.createObjectURL(shipFile) : null), [shipFile]);
  useEffect(() => () => shipPreview && URL.revokeObjectURL(shipPreview), [shipPreview]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const siteUrl = typeof window !== "undefined" ? window.location.origin : "";
  const orderUrl = `${siteUrl}/pesanan/${order.order_number}`;

  const waMessage = {
    waiting_payment: `Halo ${order.customer_name}, pesanan ${order.order_number} masih menunggu pembayaran. Silakan transfer dan unggah bukti di ${orderUrl}`,
    waiting_verification: `Halo ${order.customer_name}, bukti transfer pesanan ${order.order_number} belum bisa kami verifikasi. Mohon unggah ulang bukti transfer di ${orderUrl}`,
    paid: `Halo ${order.customer_name}, pembayaran pesanan ${order.order_number} sudah kami terima. Pesanan segera kami proses dan kirim.`,
    shipped: `Halo ${order.customer_name}, pesanan ${order.order_number} sudah dikirim via ${order.courier_service}. Nomor resi: ${order.tracking_number}. Detail: ${orderUrl}`,
    completed: `Halo ${order.customer_name}, terima kasih sudah berbelanja! Pesanan ${order.order_number} telah selesai.`,
    cancelled: `Halo ${order.customer_name}, pesanan ${order.order_number} telah dibatalkan.`,
  }[order.payment_status];

  async function run(task, message) {
    setBusy(true);
    setError("");
    try {
      const result = await task();
      if (result === false) return;
      onChanged(message);
    } catch (e) {
      setError(e?.message || "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const verify = () =>
    run(async () => {
      if (!order.payment_proof_url && !window.confirm("Pembeli belum mengunggah bukti transfer. Tandai lunas tanpa bukti?")) return false;
      const { error: e } = await supabase.rpc("confirm_payment", { p_order_id: order.id });
      if (e) throw e;
    }, "Pembayaran dikonfirmasi dan stok diperbarui.");

  const reject = () =>
    run(async () => {
      if (!window.confirm("Tolak bukti transfer ini? Pesanan kembali ke 'Menunggu Pembayaran' dan pembeli bisa mengunggah ulang.")) return false;
      const { data, error: e } = await supabase
        .from("orders")
        .update({ payment_status: "waiting_payment", payment_proof_url: null })
        .eq("id", order.id)
        .eq("payment_status", "waiting_verification")
        .select("id");
      if (e) throw e;
      if (!data?.length) throw new Error("Status pesanan sudah berubah. Muat ulang halaman.");
      await removeFromBucket("payment-proofs", order.payment_proof_url);
    }, "Bukti transfer ditolak. Hubungi pembeli lewat WhatsApp.");

  const cancel = () =>
    run(async () => {
      const extra = order.payment_status === "paid" ? " Stok barang akan dikembalikan." : "";
      if (!window.confirm(`Batalkan pesanan ${order.order_number}?${extra} Tindakan ini tidak bisa dibatalkan.`)) return false;
      const { error: e } = await supabase.rpc("cancel_order", { p_order_id: order.id });
      if (e) throw e;
    }, "Pesanan dibatalkan.");

  const del = () =>
    run(async () => {
      const extra = order.payment_status === "completed" ? " Penjualan ini juga hilang dari laporan di Dashboard." : "";
      const ok = window.confirm(
        `Hapus permanen pesanan ${order.order_number}?\n\nData pesanan, bukti transfer, dan bukti pengiriman akan dihapus dari database dan TIDAK bisa dikembalikan.${extra}`
      );
      if (!ok) return false;
      const { data, error: e } = await supabase.rpc("admin_delete_orders", { p_ids: [order.id] });
      if (e) throw e;
      if (!data?.length) throw new Error("Pesanan pada status ini tidak bisa dihapus. Batalkan atau tandai selesai dulu.");
      await removeFromBucket("payment-proofs", order.payment_proof_url);
      await removeFromBucket("shipping-proofs", order.shipping_proof_url);
    }, "Pesanan dihapus.");

  const ship = () =>
    run(async () => {
      if (courier.trim().length < 2) throw new Error("Isi nama kurir.");
      if (tracking.trim().length < 4) throw new Error("Isi nomor resi.");
      if (!shipFile) throw new Error("Unggah foto bukti pengiriman (foto resi atau paket).");

      const { url } = await uploadToBucket("shipping-proofs", shipFile, order.order_number);
      const { data, error: e } = await supabase
        .from("orders")
        .update({
          courier_service: courier.trim(),
          tracking_number: tracking.trim(),
          shipping_proof_url: url,
          payment_status: "shipped",
        })
        .eq("id", order.id)
        .eq("payment_status", "paid")
        .select("id");
      if (e || !data?.length) {
        await removeFromBucket("shipping-proofs", url);
        throw e || new Error("Status pesanan sudah berubah. Muat ulang halaman.");
      }
    }, "Pesanan ditandai dikirim.");

  const complete = () =>
    run(async () => {
      const { data, error: e } = await supabase
        .from("orders")
        .update({ payment_status: "completed" })
        .eq("id", order.id)
        .eq("payment_status", "shipped")
        .select("id");
      if (e) throw e;
      if (!data?.length) throw new Error("Status pesanan sudah berubah. Muat ulang halaman.");
    }, "Pesanan ditandai selesai.");

  function onPickShipFile(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const problem = validateImage(f);
    if (problem) return setError(problem);
    setError("");
    setShipFile(f);
  }

  const canVerify = ["waiting_payment", "waiting_verification"].includes(order.payment_status);
  const canCancel = ["waiting_payment", "waiting_verification", "paid"].includes(order.payment_status);
  const canDelete = DELETABLE_STATUSES.includes(order.payment_status);
  const [addressLines, ...locationLines] = String(order.shipping_address).split("\n");

  return (
    <div className="fixed inset-0 z-[500] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={() => !busy && onClose()} aria-hidden="true" />

      <aside className="relative flex h-full w-full max-w-[560px] flex-col overflow-hidden bg-surface shadow-card sm:rounded-l-2xl" role="dialog" aria-modal="true" aria-label={`Pesanan ${order.order_number}`}>
        <div className="flex items-start justify-between border-b border-line px-7 py-5">
          <div>
            <h2 className="text-lg font-extrabold">{order.order_number}</h2>
            <p className="text-[12px] text-soft">Pesanan dari {order.customer_name}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Tutup" className="px-2 text-2xl leading-none text-soft">
            ×
          </button>
        </div>

        <div className="flex-1 space-y-8 overflow-y-auto px-7 py-6">
          <div className="flex items-center justify-between">
            <span className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${status.cls}`}>{status.label}</span>
            <span className="text-[12px] text-soft">{formatDateTime(order.created_at)}</span>
          </div>

          <Section title="Pembeli">
            <p className="text-[14px] font-semibold">{order.customer_name}</p>
            <p className="text-[13px] text-mute">{order.customer_whatsapp}</p>
            <p className="mt-2 whitespace-pre-line text-[13px] text-mute">
              {addressLines}
              {locationLines.length ? `\n${locationLines.join("\n")}` : ""}
            </p>
          </Section>

          <Section title="Rincian Pesanan">
            <ul className="divide-y divide-line border border-line">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 px-4 py-3 text-[13px]">
                  <span>
                    <span className="block font-medium">{i.product_name}</span>
                    <span className="text-[12px] text-soft">
                      Ukuran {i.size} · {i.quantity} × {formatRupiah(i.price_at_purchase)}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">{formatRupiah(i.price_at_purchase * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 bg-subtle px-4 py-3 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-mute">Subtotal</dt>
                <dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Ongkir ({order.courier_service})</dt>
                <dd className="tabular-nums">{formatRupiah(order.shipping_cost)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-soft">Kode unik</dt>
                <dd className="tabular-nums text-soft">+{formatRupiah(order.unique_code)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-[15px] font-bold">
                <dt>Harus Ditransfer</dt>
                <dd className="tabular-nums">{formatRupiah(order.total_amount)}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Bukti Transfer">
            {order.payment_proof_url ? (
              <a href={order.payment_proof_url} target="_blank" rel="noopener noreferrer" className="inline-block">
                <img src={order.payment_proof_url} alt="Bukti transfer" className="max-h-72 border border-line object-contain" />
                <span className="mt-1 block text-[12px] text-soft underline">Buka ukuran penuh</span>
              </a>
            ) : (
              <p className="text-[13px] text-soft">Belum ada bukti transfer.</p>
            )}

            {canVerify && (
              <div className="mt-4 flex gap-3">
                <button type="button" onClick={verify} disabled={busy} className={`${btnPrimary} flex-1`}>
                  ✓ {order.payment_proof_url ? "Verifikasi (Lunas)" : "Tandai Lunas"}
                </button>
                {order.payment_status === "waiting_verification" && (
                  <button type="button" onClick={reject} disabled={busy} className={btnSm}>
                    Tolak
                  </button>
                )}
              </div>
            )}
          </Section>

          {order.payment_status === "paid" && (
            <Section title="Informasi Pengiriman">
              <div className="space-y-4">
                <div>
                  <label htmlFor="od-courier" className={labelClass}>Kurir</label>
                  <input id="od-courier" className={inputClass} value={courier} onChange={(e) => setCourier(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="od-resi" className={labelClass}>Nomor Resi</label>
                  <input id="od-resi" className={inputClass} value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Masukkan nomor resi pengiriman" />
                </div>
                <div>
                  <span className={labelClass}>Foto Bukti Pengiriman</span>
                  <label className="flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-line px-4 py-6 text-center text-[13px] text-soft hover:border-ink">
                    {shipPreview ? (
                      <img src={shipPreview} alt="Pratinjau bukti pengiriman" className="max-h-48 object-contain" />
                    ) : (
                      "Foto resi atau paket"
                    )}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPickShipFile} />
                  </label>
                </div>
                <button type="button" onClick={ship} disabled={busy} className={`${btnPrimary} w-full`}>
                  {busy ? "Menyimpan…" : "Simpan & Tandai Dikirim"}
                </button>
              </div>
            </Section>
          )}

          {(order.payment_status === "shipped" || order.payment_status === "completed") && (
            <Section title="Informasi Pengiriman">
              <dl className="space-y-1.5 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-mute">Kurir</dt>
                  <dd className="font-semibold">{order.courier_service}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-mute">Nomor Resi</dt>
                  <dd className="font-semibold tabular-nums">{order.tracking_number}</dd>
                </div>
              </dl>
              {order.shipping_proof_url && (
                <a href={order.shipping_proof_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
                  <img src={order.shipping_proof_url} alt="Bukti pengiriman" className="max-h-56 border border-line object-contain" />
                </a>
              )}
              {order.payment_status === "shipped" && (
                <button type="button" onClick={complete} disabled={busy} className={`${btnSm} mt-4`}>
                  Tandai Selesai
                </button>
              )}
            </Section>
          )}

          {error && (
            <p role="alert" className="border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-[13px] text-sale">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-line px-7 py-4">
          <a
            href={waLink(order.customer_whatsapp, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btnSm} flex-1 text-center`}
          >
            {order.payment_status === "shipped" ? "Kirim Info Resi via WhatsApp" : "Chat Pembeli via WhatsApp"}
          </a>
          {canCancel && (
            <button type="button" onClick={cancel} disabled={busy} className={`${btnSm} !text-sale`}>
              Batalkan Pesanan
            </button>
          )}
          {canDelete && (
            <button type="button" onClick={del} disabled={busy} className={`${btnSm} !text-sale`}>
              Hapus Pesanan
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
