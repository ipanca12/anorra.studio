"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { ORDER_PREFIX } from "@/lib/config";
import { fieldClass, fieldLabel } from "@/components/formStyles";
import LocationSearch from "@/components/checkout/LocationSearch";
import CourierOptions from "@/components/checkout/CourierOptions";
import OrderSummary from "@/components/checkout/OrderSummary";

const WA_PATTERN = /^(\+?62|0)8\d{7,12}$/;

export default function CheckoutForm({ compact = false }) {
  const router = useRouter();
  const { items, ready, subtotal, totalWeight, clear } = useCart();

  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [destination, setDestination] = useState(null);

  const [options, setOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [selectedKey, setSelectedKey] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState("");

  // Nama & WhatsApp dari checkout di game (/game), dipakai sekali lalu dihapus
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("checkout:prefill");
      if (!raw) return;
      sessionStorage.removeItem("checkout:prefill");
      const p = JSON.parse(raw);
      if (typeof p.name === "string") setName(p.name.slice(0, 100));
      if (typeof p.whatsapp === "string") setWhatsapp(p.whatsapp.slice(0, 20));
    } catch {}
  }, []);

  // Hitung ongkir tiap kali tujuan atau berat berubah
  useEffect(() => {
    setOptions([]);
    setSelectedKey(null);
    setOptionsError("");
    if (!destination || totalWeight <= 0) return;

    const ctrl = new AbortController();
    setOptionsLoading(true);
    fetch("/api/shipping/cost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destination: destination.id, weight: totalWeight }),
      signal: ctrl.signal,
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Gagal menghitung ongkir.");
        setOptions(json.options || []);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setOptionsError(e.message);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setOptionsLoading(false);
      });

    return () => ctrl.abort();
  }, [destination, totalWeight]);

  const selected = options.find((o) => o.key === selectedKey) || null;
  const hasIssue = items.some((i) => i.unavailable);

  function validate() {
    if (name.trim().length < 2) return "Nama lengkap wajib diisi.";
    if (!WA_PATTERN.test(whatsapp.replace(/[\s-]/g, ""))) return "Nomor WhatsApp tidak valid (contoh: 081234567890).";
    if (address.trim().length < 10) return "Alamat lengkap minimal 10 karakter (jalan, nomor, RT/RW).";
    if (!destination) return "Pilih lokasi tujuan (kelurahan/kecamatan/kode pos).";
    if (!selected) return "Pilih kurir dan layanan pengiriman.";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);

    setError("");
    setSubmitting(true);
    const { data, error: rpcError } = await supabase.rpc("create_order", {
      p_customer_name: name.trim(),
      p_whatsapp: whatsapp.trim(),
      p_address: address.trim(),
      p_destination_label: destination.label,
      p_courier_service: `${selected.courier} ${selected.service}`,
      p_shipping_cost: selected.cost,
      p_items: items.map((i) => ({ product_id: i.productId, size: i.size, quantity: i.qty })),
      p_prefix: ORDER_PREFIX,
    });

    if (rpcError || !data?.order_number) {
      setSubmitting(false);
      return setError(rpcError?.message || "Gagal membuat pesanan. Coba lagi.");
    }

    setRedirecting(true);
    clear();
    router.push(`/pesanan/${data.order_number}`);
  }

  if (redirecting) return <p className="py-20 text-center text-mute">Pesanan dibuat. Mengalihkan ke halaman pembayaran…</p>;
  if (!ready) return <p className="py-20 text-center text-mute">Memuat…</p>;

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-mute">Keranjangmu kosong.</p>
        <Link href="/#katalog" className="mt-6 inline-block text-[13px] underline underline-offset-4">
          Kembali belanja
        </Link>
      </div>
    );
  }

  if (hasIssue) {
    return (
      <div className="py-16 text-center">
        <p className="text-sale">Ada item di keranjang yang sudah tidak tersedia.</p>
        <Link href="/keranjang" className="mt-6 inline-block text-[13px] underline underline-offset-4">
          Perbarui keranjang
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? "grid grid-cols-1 gap-8" : "grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px]"}>
      <div className="space-y-10">
        <section>
          <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.12em]">1. Data Penerima</h2>
          <div className="space-y-5">
            <div>
              <label htmlFor="name" className={fieldLabel}>Nama Lengkap</label>
              <input id="name" className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
            <div>
              <label htmlFor="whatsapp" className={fieldLabel}>Nomor WhatsApp Aktif</label>
              <input
                id="whatsapp"
                type="tel"
                inputMode="tel"
                className={fieldClass}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="081234567890"
                autoComplete="tel"
              />
              <p className="mt-1.5 text-[12px] text-soft">Dipakai untuk info pesanan dan mengecek status pesananmu.</p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.12em]">2. Alamat Pengiriman</h2>
          <div className="space-y-5">
            <div>
              <label htmlFor="location" className={fieldLabel}>Kelurahan / Kecamatan / Kode Pos</label>
              <LocationSearch value={destination} onSelect={setDestination} onClear={() => setDestination(null)} />
            </div>
            <div>
              <label htmlFor="address" className={fieldLabel}>Alamat Lengkap</label>
              <textarea
                id="address"
                rows={3}
                className={`${fieldClass} resize-y`}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
                autoComplete="street-address"
              />
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-5 text-xs font-semibold uppercase tracking-[0.12em]">3. Kurir &amp; Ongkos Kirim</h2>
          <CourierOptions
            destinationChosen={Boolean(destination)}
            options={options}
            loading={optionsLoading}
            error={optionsError}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
          />
          <p className="mt-3 text-[12px] text-soft">Berat total {(totalWeight / 1000).toFixed(1)} kg.</p>
        </section>

        {error && (
          <p role="alert" className="border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-[13px] text-sale">
            {error}
          </p>
        )}
      </div>

      <OrderSummary
        items={items}
        subtotal={subtotal}
        shipping={selected?.cost ?? null}
        submitting={submitting}
        canSubmit={true}
      />
    </form>
  );
}
