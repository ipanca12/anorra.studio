"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { BRAND_NAME, LOGO_IMAGE, LOGO_SIZE } from "@/lib/config";
import { btnPrimary, cardClass, inputClass, labelClass } from "./ui";

// Boleh ketik "admin" saja (domain ditambahkan otomatis) atau email lengkap.
const DOMAIN = process.env.NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN;

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const id = username.trim();
    let email = id;
    if (!id.includes("@")) {
      if (!DOMAIN) {
        setError("NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN belum diisi di .env.local. Isi, atau login dengan email lengkap.");
        return;
      }
      email = `${id}@${DOMAIN}`;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (authError) {
      setError("Username atau password salah.");
      return;
    }
    router.replace("/nugaduh/dashboard");
  }

  return (
    <div className="flex min-h-[calc(100vh-76px)] items-center justify-center px-4 pb-12">
      <div className={`${cardClass} w-full max-w-[420px] p-6 sm:p-9`}>
        <div className="mb-8 text-center">
          {LOGO_IMAGE ? (
            <Image src={LOGO_IMAGE} alt={BRAND_NAME} width={LOGO_SIZE.width} height={LOGO_SIZE.height} priority className="mx-auto h-12 w-auto dark:invert" />
          ) : (
            <p className="text-2xl font-bold tracking-[0.14em]">{BRAND_NAME}</p>
          )}
          <h1 className="mt-5 font-heading text-[28px] font-bold leading-tight">Masuk Admin</h1>
          <p className="mt-1.5 text-[13px] text-mute">Kelola pesanan, produk, dan foto toko.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="username" className={labelClass}>Username</label>
            <input
              id="username"
              className={inputClass}
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className={`${inputClass} pr-24`}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-mute hover:text-ink"
              >
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-[13px] text-sale dark:border-[#7f1d1d] dark:bg-[#2a1515]">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading || !username || !password} className={`${btnPrimary} w-full`}>
            {loading ? "Masuk…" : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
