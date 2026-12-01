import { NextResponse } from "next/server";
import { tooMany } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const BASE = "https://rajaongkir.komerce.id/api/v1";
// Kurir yang ditawarkan ke pembeli. Kode J&T di RajaOngkir adalah "jnt".
const COURIERS = ["jne", "jnt", "sicepat"];

async function requestCost(apiKey, origin, destination, weight, courier) {
  const res = await fetch(`${BASE}/calculate/domestic-cost`, {
    method: "POST",
    headers: { key: apiKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ origin, destination, weight: String(weight), courier }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data: Array.isArray(json?.data) ? json.data : [] };
}

export async function POST(request) {
  if (tooMany(request)) return NextResponse.json({ error: "Terlalu banyak permintaan. Coba sebentar lagi." }, { status: 429 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const destination = String(body?.destination ?? "");
  const weight = Number(body?.weight);
  if (!/^\d{1,10}$/.test(destination)) {
    return NextResponse.json({ error: "Tujuan pengiriman tidak valid." }, { status: 400 });
  }
  if (!Number.isInteger(weight) || weight < 1 || weight > 50000) {
    return NextResponse.json({ error: "Berat pesanan tidak valid." }, { status: 400 });
  }

  const apiKey = process.env.RAJAONGKIR_API_KEY;
  const origin = process.env.STORE_ORIGIN_ID;
  if (!apiKey || !/^\d+$/.test(origin || "")) {
    return NextResponse.json({ error: "Layanan ongkir belum dikonfigurasi." }, { status: 500 });
  }

  // Kurir menghitung per kg; kirim minimal 1000 gram
  const billedWeight = Math.max(weight, 1000);

  try {
    let result = await requestCost(apiKey, origin, destination, billedWeight, COURIERS.join(":"));

    // Cadangan: kalau format gabungan ditolak, tanya per kurir
    if (!result.ok && result.status === 400) {
      const parts = await Promise.all(COURIERS.map((c) => requestCost(apiKey, origin, destination, billedWeight, c)));
      result = { ok: parts.some((p) => p.ok), status: 200, data: parts.flatMap((p) => p.data) };
    }

    if (result.status === 429) {
      return NextResponse.json({ error: "Batas cek ongkir tercapai. Coba lagi nanti." }, { status: 429 });
    }
    if (!result.ok) {
      return NextResponse.json({ error: "Gagal menghitung ongkir. Coba lagi." }, { status: 502 });
    }

    const options = result.data
      .map((o) => ({
        key: `${String(o.code || o.name).toLowerCase()}-${o.service}`,
        courier: String(o.name || o.code || "").toUpperCase(),
        service: String(o.service || ""),
        description: String(o.description || ""),
        cost: Number(o.cost),
        etd: String(o.etd || "").replace(/\s*days?/i, " hari").trim() || "-",
      }))
      .filter((o) => o.service && Number.isFinite(o.cost) && o.cost > 0)
      .sort((a, b) => a.cost - b.cost);

    if (options.length === 0) {
      return NextResponse.json({ error: "Tarif belum tersedia untuk tujuan ini." }, { status: 404 });
    }
    return NextResponse.json({ options });
  } catch {
    return NextResponse.json({ error: "Gagal menghubungi layanan ongkir." }, { status: 502 });
  }
}
