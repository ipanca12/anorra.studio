"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BRAND_SHORT } from "@/lib/config";
import ThemeToggle from "./ThemeToggle";
import { CameraIcon, DashboardIcon, OrdersIcon, TagIcon } from "./AdminIcons";

const TABS = [
  { href: "/nugaduh/dashboard", label: "Dashboard", Icon: DashboardIcon },
  { href: "/nugaduh/pesanan", label: "Pesanan", Icon: OrdersIcon, badge: true },
  { href: "/nugaduh/produk", label: "Produk", Icon: TagIcon },
  { href: "/nugaduh/foto-model", label: "Foto Model", Icon: CameraIcon },
];

// Pesanan yang masih perlu ditangani admin: belum bayar, menunggu verifikasi, atau perlu dikirim
const OPEN_STATUSES = ["waiting_payment", "waiting_verification", "paid"];
const THEME_KEY = "admin-theme";

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState("loading"); // loading | authed | anon
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(0);
  const [theme, setTheme] = useState("light"); // bawaan terang; pilihan tersimpan di browser
  const isLogin = pathname === "/nugaduh/login";

  // ---- tema ----
  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.style.colorScheme = theme;
    document.body.style.backgroundColor = theme === "dark" ? "#111111" : "#EAEBE6";
    return () => {
      document.documentElement.style.colorScheme = "";
      document.body.style.backgroundColor = "";
    };
  }, [theme]);

  const toggleTheme = () =>
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      return next;
    });

  // ---- login ----
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setState(data.session ? "authed" : "anon");
      setEmail(data.session?.user?.email ?? "");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setState(session ? "authed" : "anon");
      setEmail(session?.user?.email ?? "");
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (state === "anon" && !isLogin) router.replace("/nugaduh/login");
    if (state === "authed" && isLogin) router.replace("/nugaduh/dashboard");
  }, [state, isLogin, router]);

  // ---- notifikasi jumlah pesanan ----
  const refreshPending = useCallback(async () => {
    const { count, error } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("payment_status", OPEN_STATUSES);
    if (!error) setPending(count || 0);
  }, []);

  useEffect(() => {
    if (state !== "authed") return;
    refreshPending();
    const timer = setInterval(refreshPending, 20000);
    const onVisible = () => document.visibilityState === "visible" && refreshPending();
    document.addEventListener("visibilitychange", onVisible);
    const channel = supabase
      .channel("admin-orders-badge")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => refreshPending())
      .subscribe();
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [state, refreshPending]);

  useEffect(() => {
    if (state === "authed") refreshPending();
  }, [pathname, state, refreshPending]);

  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = pending > 0 && state === "authed" ? `(${pending}) ${base}` : base;
  }, [pending, pathname, state]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/nugaduh/login");
  }

  const root = `admin ${theme === "dark" ? "dark" : ""} min-h-screen overflow-x-clip bg-page text-ink`;

  if (isLogin) {
    return (
      <div className={root}>
        <div className="flex justify-end p-4">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
        {state === "authed" ? null : children}
      </div>
    );
  }

  if (state !== "authed") {
    return <div className={`${root} flex items-center justify-center text-sm text-mute`}>Memuat…</div>;
  }

  return (
    <div className={`${root} text-[14px]`}>
      <header className="sticky top-0 z-[100] border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 px-4 sm:px-6 md:flex-nowrap">
          <div className="order-1 flex h-14 items-center gap-3 sm:gap-4 md:h-16">
            <span className="text-[22px] font-bold tracking-[0.14em] sm:text-2xl">{BRAND_SHORT}</span>
            <span className="hidden border-l border-line pl-4 text-[13px] font-medium uppercase tracking-[0.04em] sm:block">Admin Panel</span>
          </div>

          <div className="order-2 ml-auto flex h-14 items-center gap-2.5 sm:gap-3 md:order-3 md:h-16">
            <span className="hidden max-w-[200px] truncate text-[13px] lg:block">{email}</span>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-line px-3.5 py-2 text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors hover:border-ink hover:bg-ink hover:text-inkfg"
            >
              Keluar
            </button>
          </div>

          <nav
            aria-label="Menu admin"
            className="no-scrollbar order-3 -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto border-t border-line px-2 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-4 md:order-2 md:mx-auto md:w-auto md:border-0 md:px-0"
          >
            {TABS.map(({ href, label, Icon, badge }) => {
              const active = pathname.startsWith(href);
              const showBadge = badge && pending > 0;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] px-3.5 py-3.5 text-[13px] font-medium uppercase tracking-[0.03em] md:px-5 md:py-[21px] md:text-[14px] ${
                    active ? "border-ink" : "border-transparent text-mute hover:text-ink"
                  }`}
                >
                  <Icon />
                  {label}
                  {showBadge && (
                    <>
                      <span aria-hidden="true" className="inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-sale px-1.5 text-[11px] font-bold leading-none text-white">
                        {pending > 99 ? "99+" : pending}
                      </span>
                      <span className="sr-only">, {pending} pesanan perlu ditangani</span>
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto min-w-0 max-w-[1280px] px-4 py-6 sm:px-6 sm:py-9">{children}</main>
    </div>
  );
}
