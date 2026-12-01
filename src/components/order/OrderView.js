"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BANK, CONTACT } from "@/lib/config";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { statusInfo } from "@/lib/orderStatus";
import CheckoutSteps from "@/components/CheckoutSteps";
import CopyButton from "@/components/order/CopyButton";
import PaymentProofUpload from "@/components/order/PaymentProofUpload";

function Card({ title, children }) {
  return (
    <section className="border border-line bg-white p-6">
      {title && <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.12em]">{title}</h2>}
      {children}
    </section>
  );
}

function ProofImage({ src, alt }) {
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="inline-block">
      <img src={src} alt={alt} className="max-h-64 border border-line object-contain" />
    </a>
  );
}

export default function OrderView({ orderNumber }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading"); // loading | ok | notfound | error

  const load = useCallback(async () => {
    const { data: result, error } = await supabase.rpc("get_order", { p_order_number: orderNumber });
    if (error) return setState("error");
    if (!result) return setState("notfound");
    setData(result);
    setState("ok");
  }, [orderNumber]);

  useEffect(() => {
    load();
  }, [load]);

  if (state === "loading") return <p className="py-24 text-center text-mute">Memuat pesanan…</p>;

  if (state === "notfound" || state === "error") {
    return (
      <div className="py-20 text-center">
        <p className="text-mute">
          {state === "notfound" ? "Pesanan dengan nomor ini tidak ditemukan." : "Pesanan belum bisa dimuat. Coba lagi nanti."}
        </p>
        <Link href="/cek-pesanan" className="mt-6 inline-block text-[13px] underline underline-offset-4">
          Cek pesanan lain
        </Link>
      </div>
    );
  }

  const { order, items } = data;
  const status = statusInfo(order.payment_status);
  const subtotal = items.reduce((n, i) => n + i.price_at_purchase * i.quantity, 0);
  const totalText = formatRupiah(order.total_amount);
  const head = totalText.slice(0, -3);
  const tail = totalText.slice(-3); // 3 digit terakhir = kode unik
  const [addressLines, ...locationLines] = String(order.shipping_address).split("\n");
  const waLink = `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(
    `Halo, saya mau tanya pesanan ${order.order_number}`
  )}`;

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
      <CheckoutSteps current={3} />

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-soft">Nomor Pesanan</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl font-semibold tracking-wide">{order.order_number}</h1>
            <CopyButton text={order.order_number} />
          </div>
          <p className="mt-1 text-[12px] text-soft">{formatDateTime(order.created_at)}</p>
        </div>
        <span className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${status.cls}`}>{status.label}</span>
      </div>

      <div className="space-y-6">
        {order.payment_status === "waiting_payment" && (
          <Card title="Instruksi Pembayaran">
            <p className="text-[13px] text-mute">Transfer tepat sebesar nominal di bawah ini, termasuk 3 digit terakhir.</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-wash px-5 py-4">
              <p className="text-3xl font-bold tabular-nums">
                {head}
                <span className="bg-ink px-1 text-white">{tail}</span>
              </p>
              <CopyButton text={String(order.total_amount)} label="Salin Nominal" />
            </div>

            <dl className="mt-5 space-y-2 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Bank</dt>
                <dd className="font-semibold">{BANK.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-mute">No. Rekening</dt>
                <dd className="flex items-center gap-3 font-semibold tabular-nums">
                  {BANK.account}
                  {BANK.account && <CopyButton text={BANK.account} />}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Atas Nama</dt>
                <dd className="font-semibold">{BANK.holder}</dd>
              </div>
            </dl>

            <div className="mt-8 border-t border-line pt-6">
              <PaymentProofUpload orderNumber={order.order_number} hasProof={false} onDone={load} />
            </div>
          </Card>
        )}

        {order.payment_status === "waiting_verification" && (
          <Card title="Bukti Transfer Diterima">
            <p className="mb-4 text-[14px] text-mute">
              Terima kasih! Pembayaranmu sedang kami periksa. Status akan berubah setelah diverifikasi.
            </p>
            {order.payment_proof_url && <ProofImage src={order.payment_proof_url} alt="Bukti transfer" />}
            <div className="mt-8 border-t border-line pt-6">
              <PaymentProofUpload orderNumber={order.order_number} hasProof onDone={load} />
            </div>
            <button type="button" onClick={load} className="mt-5 text-[13px] underline underline-offset-4">
              Muat ulang status
            </button>
          </Card>
        )}

        {order.payment_status === "paid" && (
          <Card title="Pembayaran Terverifikasi">
            <p className="text-[14px] text-mute">Pembayaranmu sudah kami terima. Pesanan sedang disiapkan dan akan segera dikirim.</p>
            <button type="button" onClick={load} className="mt-4 text-[13px] underline underline-offset-4">
              Muat ulang status
            </button>
          </Card>
        )}

        {(order.payment_status === "shipped" || order.payment_status === "completed") && (
          <Card title={order.payment_status === "completed" ? "Pesanan Selesai" : "Pesanan Dikirim"}>
            <dl className="space-y-2 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Kurir</dt>
                <dd className="font-semibold">{order.courier_service}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-mute">Nomor Resi</dt>
                <dd className="flex items-center gap-3 font-semibold tabular-nums">
                  {order.tracking_number || "-"}
                  {order.tracking_number && <CopyButton text={order.tracking_number} />}
                </dd>
              </div>
            </dl>
            {order.shipping_proof_url && (
              <div className="mt-5">
                <p className="mb-2 text-[12px] text-soft">Bukti pengiriman</p>
                <ProofImage src={order.shipping_proof_url} alt="Bukti pengiriman" />
              </div>
            )}
          </Card>
        )}

        {order.payment_status === "cancelled" && (
          <Card title="Pesanan Dibatalkan">
            <p className="text-[14px] text-mute">Pesanan ini dibatalkan. Ada pertanyaan? Hubungi kami lewat WhatsApp.</p>
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-[13px] underline underline-offset-4">
              Chat WhatsApp
            </a>
          </Card>
        )}

        <Card title="Rincian Pesanan">
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-[14px] first:pt-0">
                <span className="min-w-0">
                  <span className="block font-medium">{i.product_name}</span>
                  <span className="text-[12px] text-soft">
                    Ukuran {i.size} · {i.quantity} × {formatRupiah(i.price_at_purchase)}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">{formatRupiah(i.price_at_purchase * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-mute">Subtotal</dt>
              <dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mute">Ongkos kirim ({order.courier_service})</dt>
              <dd className="tabular-nums">{formatRupiah(order.shipping_cost)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mute">Kode unik</dt>
              <dd className="tabular-nums">{formatRupiah(order.unique_code)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total transfer</dt>
              <dd className="tabular-nums">{totalText}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Dikirim Ke">
          <p className="text-[14px] font-semibold">{order.customer_name}</p>
          <p className="text-[13px] text-mute">{order.customer_whatsapp}</p>
          <p className="mt-3 whitespace-pre-line text-[14px] text-mute">
            {addressLines}
            {locationLines.length ? `\n${locationLines.join("\n")}` : ""}
          </p>
        </Card>

        <p className="text-center text-[12px] text-soft">
          Simpan nomor pesanan <strong>{order.order_number}</strong> untuk mengecek status kapan saja di{" "}
          <Link href="/cek-pesanan" className="underline underline-offset-4">
            Cek Pesanan
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
