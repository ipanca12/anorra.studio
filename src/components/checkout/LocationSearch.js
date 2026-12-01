"use client";

import { useEffect, useState } from "react";
import { fieldClass } from "@/components/formStyles";

// Cari kelurahan / kecamatan / kode pos (debounce 500 ms) lewat /api/shipping/destination
export default function LocationSearch({ value, onSelect, onClear }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/shipping/destination?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Gagal mencari lokasi.");
        setResults(json.results || []);
      } catch (e) {
        if (e.name !== "AbortError") {
          setError(e.message);
          setResults([]);
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  if (value) {
    return (
      <div className="flex items-start justify-between gap-4 border border-ink px-4 py-3.5">
        <div className="text-[14px]">
          <p className="font-medium">{value.label}</p>
          <p className="mt-1 text-[12px] text-soft">
            Kel. {value.subdistrict} · Kec. {value.district} · {value.city} · {value.province} · {value.zip}
          </p>
        </div>
        <button type="button" onClick={onClear} className="shrink-0 text-[13px] underline underline-offset-4">
          Ganti
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        id="location"
        type="text"
        className={fieldClass}
        placeholder="Ketik kelurahan, kecamatan, atau kode pos"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoComplete="off"
        aria-describedby="location-status"
      />

      <div id="location-status" aria-live="polite" className="mt-2 text-[13px]">
        {query.trim().length > 0 && query.trim().length < 3 && <p className="text-soft">Ketik minimal 3 karakter.</p>}
        {loading && <p className="text-soft">Mencari…</p>}
        {error && <p className="text-sale">{error}</p>}
        {!loading && !error && query.trim().length >= 3 && results.length === 0 && (
          <p className="text-soft">Lokasi tidak ditemukan. Coba kata kunci lain.</p>
        )}
      </div>

      {results.length > 0 && (
        <ul className="mt-1 max-h-64 overflow-y-auto border border-line bg-white">
          {results.map((r) => (
            <li key={r.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  onSelect(r);
                  setQuery("");
                  setResults([]);
                }}
                className="block w-full px-4 py-3 text-left text-[13px] hover:bg-wash"
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
