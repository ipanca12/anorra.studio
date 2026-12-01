import { NextResponse } from "next/server";
import { tooMany } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const BASE = "https://rajaongkir.komerce.id/api/v1";
const TTL_MS = 10 * 60 * 1000;
const cache = new Map(); // hemat kuota API: hasil pencarian yang sama disimpan 10 menit

export async function GET(request) {
  if (tooMany(request)) return NextResponse.json({ error: "Terlalu banyak permintaan. Coba sebentar lagi." }, { status: 429 });
  const q = (new URL(request.url).searchParams.get("q") || "").trim();
  if (q.length < 3 || q.length > 60) {
    return NextResponse.json({ error: "Ketik minimal 3 karakter." }, { status: 400 });
  }

  const apiKey = process.env.RAJAONGKIR_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Layanan ongkir belum dikonfigurasi." }, { status: 500 });
  }

  const cacheKey = q.toLowerCase();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS) return NextResponse.json({ results: hit.results });

  try {
    const res = await fetch(
      `${BASE}/destination/domestic-destination?search=${encodeURIComponent(q)}&limit=10&offset=0`,
      { headers: { key: apiKey }, cache: "no-store" }
    );
    const json = await res.json().catch(() => null);

    if (res.status === 429) {
      return NextResponse.json({ error: "Batas pencarian lokasi tercapai. Coba lagi nanti." }, { status: 429 });
    }
    if (!res.ok || !json) {
      return NextResponse.json({ error: "Gagal mencari lokasi. Coba lagi." }, { status: 502 });
    }

    const results = (json.data || []).map((d) => ({
      id: String(d.id),
      label: d.label,
      subdistrict: d.subdistrict_name,
      district: d.district_name,
      city: d.city_name,
      province: d.province_name,
      zip: d.zip_code,
    }));

    if (cache.size > 200) cache.clear();
    cache.set(cacheKey, { at: Date.now(), results });
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Gagal menghubungi layanan ongkir." }, { status: 502 });
  }
}
