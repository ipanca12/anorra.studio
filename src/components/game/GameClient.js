"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createMusic } from "./music";
import DjPanel from "./DjPanel";
import LoadingScreen from "./LoadingScreen";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { createGame } from "@/components/game/createGame";
import ProductModal from "@/components/game/ProductModal";
import CheckoutPanel from "@/components/game/CheckoutPanel";
import ChatBubble from "@/components/game/ChatBubble";
import CartPanel from "@/components/game/CartPanel";
import QuickCheckout from "@/components/game/QuickCheckout";
import OrderStatusPanel from "@/components/game/OrderStatusPanel";

// Nama pelanggan (NPC) di toko
const NPC_NAMES = { npc1: "Taufan", npc2: "Annisa", npc3: "Ojan", akial: "Akial" };

export default function GameClient() {
  const router = useRouter();
  const labels = useRef({});
  const dialog = useRef(null);
  const iosRef = useRef(false); // iPhone: tombol/label boleh rapat ke tepi atas (keranjang pindah ke kiri), supaya tidak turun menutupi wajah
  const { count } = useCart();
  const mount = useRef(null);
  const bubble = useRef(null);
  const bridge = useRef({ input: {}, paused: false });
  const actionRef = useRef(() => {});
  const chatOpen = useRef(false);

  const [products, setProducts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [pct, setPct] = useState(8);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    // sebelum produk datang: bar merayap pelan sampai 30%
    const t = setInterval(() => setPct((p) => (p < 30 ? p + 2 : p)), 250);
    return () => clearInterval(t);
  }, []);
  const [near, setNear] = useState(null);
  const [panel, setPanel] = useState(null); // { kind: "product", items } | { kind: "chat", who } | { kind: "checkout" }

  useEffect(() => {
    supabase
      .from("products")
      .select("id, name, slug, description, price, compare_price, weight, image_url, images, sizes_stock, category")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        setFailed(!!error);
        setProducts(data || []);
        setPct((p) => Math.max(p, 35));
      });
  }, []);

  // HP/tablet: isi nama & WhatsApp dulu, lalu pindah ke halaman checkout asli (layar tegak, keyboard tidak menutupi form); keranjang ikut karena tersimpan di browser
  function goCheckout() {
    open({ kind: window.matchMedia("(pointer:coarse)").matches ? "quick" : "checkout" });
  }
  function open(next) {
    bridge.current.paused = true;
    bridge.current.input = {};
    chatOpen.current = next.kind === "chat";
    bridge.current.talkTo = next.kind === "chat" ? next.who : null; // karakter yang diajak bicara berhenti & menghadap pemain
    setPanel(next);
  }
  function close() {
    bridge.current.paused = false;
    chatOpen.current = false;
    bridge.current.talkTo = null;
    setPanel(null);
  }
  actionRef.current = () => {
    if (!near || panel) return;
    if (near.type === "shelf") open({ kind: "product", items: products, start: near.start });
    else if (near.type === "dj") open({ kind: "dj" });
    else open({ kind: "chat", who: near.type === "npc" ? near.key : near.type === "cashier" ? "kasir" : "pelayan" });
  };

  useEffect(() => {
    if (!products) return;
    const b = bridge.current;
    b.onNear = setNear;
    b.onAction = () => actionRef.current();
    b.onProgress = (v) => setPct((p) => Math.max(p, 35 + Math.round(v * 60)));
    b.onReady = () => { setPct(100); setTimeout(() => setLoaded(true), 600); };
    b.setLabels = (list) => {
      for (const [type, x, y] of list) {
        const el = labels.current[type];
        if (el) el.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(y, 56))}px) translate(-50%, -100%)`; // jangan terpotong di tepi atas
      }
    };
    b.setBubble = (x, y) => {
      const el = bubble.current;
      if (!el) return;
      // Obrolan: kotak dialog di bawah, di sisi layar yang berlawanan dari NPC supaya NPC & pemain tidak tertutup
      if (chatOpen.current && dialog.current) {
        const left = x > window.innerWidth / 2;
        dialog.current.style.left = left ? "12px" : "auto";
        dialog.current.style.right = left ? "auto" : "12px";
        return;
      }
      const w = el.offsetWidth || 200;
      const h = el.offsetHeight || 40;
      const vw = window.innerWidth;
      // Obrolan: kalau tidak muat di atas kepala NPC (layar pendek), tempel di sisi layar yang berlawanan agar NPC & pemain tidak tertutup
      const dock = chatOpen.current && (y - h < 80 || window.innerHeight < 520);
      el.dataset.docked = dock ? "1" : "0";
      if (dock) {
        const left = x > vw / 2 ? 12 : vw - w - 12;
        el.style.transform = `translate(${Math.round(left)}px, 64px)`;
        return;
      }
      const cx = Math.min(Math.max(x, w / 2 + 8), vw - w / 2 - 8);
      const cy = Math.max(y, h + (iosRef.current ? 6 : 70));
      el.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px) translate(-50%, -100%)`;
    };
    let game;
    let dead = false;
    // Putar layar (landscape -> potret -> landscape) membuat ukuran kanvas basi: samakan lagi dengan wadahnya
    const el = mount.current;
    const timers = [];
    const sync = () => {
      if (dead || !game?.canvas || !el?.clientWidth) return; // game sudah dibuang / belum siap
      try {
        game.scale.resize(el.clientWidth * (game.R || 1), el.clientHeight * (game.R || 1));
      } catch {}
    };
    const later = () => [0, 150, 400, 900].forEach((t) => timers.push(setTimeout(sync, t)));
    createGame(el, products, b).then((g) => {
      if (dead) g.destroy(true);
      else {
        game = g;
        later();
      }
    });
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener("orientationchange", later);
    window.addEventListener("resize", later);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      ro.disconnect();
      window.removeEventListener("orientationchange", later);
      window.removeEventListener("resize", later);
      game?.destroy(true);
    };
  }, [products]);

  const steer = (ax, ay) => {
    bridge.current.input = { ...bridge.current.input, ax, ay };
  };

  // Layar penuh: dicoba otomatis pada sentuhan pertama saat landscape (peramban mewajibkan sentuhan pengguna)
  const [canFull, setCanFull] = useState(false);
  useEffect(() => {
    setCanFull(!!document.fullscreenEnabled);
    const coarse = window.matchMedia("(pointer:coarse)").matches;
    if (!coarse) return;
    const tryFull = () => {
      if (document.fullscreenElement || !document.fullscreenEnabled || window.innerHeight > window.innerWidth) return;
      document.documentElement.requestFullscreen?.({ navigationUI: "hide" })
        .then(() => screen.orientation?.lock?.("landscape").catch(() => {}))
        .catch(() => {});
    };
    window.addEventListener("pointerdown", tryFull);
    window.addEventListener("orientationchange", tryFull);
    return () => {
      window.removeEventListener("pointerdown", tryFull);
      window.removeEventListener("orientationchange", tryFull);
    };
  }, []);
  const [iosHint, setIosHint] = useState(false);
  const [isIos, setIsIos] = useState(false);
  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIos(ios);
    iosRef.current = ios;
    setIosHint(ios && !navigator.standalone);
  }, []);
  const music = useRef(null);
  if (!music.current && typeof window !== "undefined") music.current = createMusic();
  const [muted, setMuted] = useState(false);
  const wasOn = useRef(false);
  useEffect(() => {
    const m = music.current;
    let off = false, last = 0;
    try { off = localStorage.getItem("game:muted") === "1"; last = Number(localStorage.getItem("game:track")) || 0; } catch {}
    setMuted(off);
    const go = () => { if (!off) m.play(last); };
    const vis = () => {
      if (document.hidden) { wasOn.current = m.current >= 0; last = Math.max(m.current, 0); m.stop(); }
      else if (wasOn.current && !off) m.play(last);
    };
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      document.removeEventListener("visibilitychange", vis);
      m.stop();
    };
  }, []);
  function setMute(v) {
    setMuted(v);
    try { localStorage.setItem("game:muted", v ? "1" : "0"); } catch {}
  }
  function toggleMute() {
    const m = music.current;
    if (muted || m.current < 0) { setMute(false); m.play(Math.max(m.current, 0)); }
    else { setMute(true); m.stop(); }
  }
  function djPlay(i) {
    setMute(false);
    music.current.play(i);
    try { localStorage.setItem("game:track", String(i)); } catch {}
  }
  function djStop() { setMute(true); music.current.stop(); }
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
  }

  return (
    <div className="relative h-[100dvh] w-full touch-manipulation select-none overflow-hidden bg-[#1a1a1a] [&_input]:!text-[16px] [&_select]:!text-[16px] [&_textarea]:!text-[16px]">
      <div ref={mount} className="absolute inset-0 [&_canvas]:[image-rendering:pixelated]" />

      {products && failed && <Overlay>Gagal memuat produk. Muat ulang halaman.</Overlay>}
      {products && !failed && products.length === 0 && <Overlay>Belum ada produk di toko.</Overlay>}

      {/* gelembung interaksi / obrolan, mengikuti posisi rak atau kepala NPC di layar */}
      <div ref={bubble} className="pointer-events-none absolute left-0 top-0 z-10" style={{ visibility: near && !panel ? "visible" : "hidden" }}>

          <button
            type="button"
            onClick={() => actionRef.current()}
            className={`pointer-events-auto relative mb-2 whitespace-nowrap rounded-xl bg-black px-4 py-2.5 text-[13px] font-semibold uppercase tracking-wide text-white shadow-lg after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-[7px] after:border-transparent after:border-t-black after:content-[''] [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:text-[11px]`}
          >
            {near?.type === "shelf" ? "Lihat detail / Beli" : near?.type === "dj" ? "Mainkan musik" : near?.type === "cashier" ? "Tanya kasir" : near?.type === "npc" ? `Ngobrol sama ${NPC_NAMES[near.key]}` : "Tanya pelayan"}
          </button>
      </div>

      {panel?.kind === "chat" && (
        <div ref={dialog} className="absolute bottom-3 left-3 z-20 w-[min(640px,calc(100vw-24px))] [@media(max-height:520px)]:bottom-2 [@media(max-height:520px)]:w-[min(580px,66vw)]">
          <ChatBubble who={panel.who} products={products || []} onClose={close} onProduct={(p) => open({ kind: "product", items: products, start: Math.max(0, products.findIndex((x) => x.id === p.id)) })} onCheckout={() => goCheckout()} onOrders={() => open({ kind: "orders" })} />
        </div>
      )}

      {/* label tetap di atas kasir, pelayan & meja DJ (disembunyikan saat tombol interaksi atau obrolannya tampil) */}
      {["cashier", "pelayan", "dj"].map((t) => (
        <div
          key={t}
          ref={(el) => (labels.current[t] = el)}
          className="pointer-events-none absolute left-0 top-0 z-[9] whitespace-nowrap [text-shadow:0_1px_3px_rgba(0,0,0,0.7)] rounded-xl bg-[var(--lb)] px-4 py-2.5 text-[13px] font-semibold uppercase tracking-wide text-white shadow-[0_2px_10px_rgba(0,0,0,0.15)] ring-1 ring-white/15 after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-[7px] after:border-transparent after:border-t-[color:var(--lb)] after:content-[''] [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:text-[11px]"
          style={{ "--lb": "rgba(0,0,0,0.38)", visibility: panel || near?.type === t ? "hidden" : "visible" }}
        >
          {t === "cashier" ? "Tanya kasir" : t === "dj" ? "Mainkan musik" : "Tanya pelayan"}
        </div>
      ))}

      {/* kiri atas: kembali ke toko + layar penuh */}
      <div className="absolute left-3 top-3 z-10 flex gap-2 [@media(max-height:520px)]:left-2 [@media(max-height:520px)]:top-2">
        {!isIos && (        <Link href="/" className="rounded-lg bg-white/90 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink shadow [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:text-[10px]">
            ← Toko
          </Link>)}
        <button type="button" onClick={toggleMute} aria-label={muted ? "Nyalakan musik" : "Matikan musik"} className="rounded-lg bg-white/90 px-2.5 py-2 text-[13px] leading-none text-ink shadow [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5">
          {muted ? "🔇" : "🔊"}
        </button>
        {canFull && (
          <button type="button" onClick={toggleFull} aria-label="Layar penuh" className="rounded-lg bg-white/90 px-2.5 py-2 text-[13px] leading-none text-ink shadow [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1.5">
            ⛶
          </button>
        )}
      </div>

      {iosHint && (
        <div className="absolute inset-x-0 bottom-2 z-20 mx-auto flex w-fit max-w-[70%] items-center gap-2 rounded-lg bg-black/80 px-3 py-1.5 text-[11px] text-white [@media(pointer:fine)]:hidden">
          <span>Layar penuh di iPhone/iPad: Bagikan → Tambah ke Layar Utama, lalu buka dari ikonnya.</span>
          <button type="button" aria-label="Tutup petunjuk" onClick={() => setIosHint(false)} className="text-base leading-none">✕</button>
        </div>
      )}

      {/* tengah atas: keranjang (di layar pendek jadi kapsul kecil) */}
      <div className={isIos ? "absolute left-1.5 top-2 z-10 flex w-[68px] flex-col items-center gap-1.5 rounded-2xl bg-white p-1.5 text-ink shadow-xl" : `absolute left-1/2 top-3 z-10 w-[220px] -translate-x-1/2 rounded-2xl bg-white p-3 text-ink shadow-xl [@media(max-height:520px)]:top-2 [@media(max-height:520px)]:flex [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:items-center [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:rounded-full [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:pl-3 [@media(max-height:520px)]:pr-1.5`}>
        <button type="button" onClick={() => !panel && open({ kind: "cart" })} aria-label="Lihat isi keranjang" className={isIos ? "flex w-full items-center justify-center py-1" : "flex w-full items-center gap-3 text-left"}>
          <span className="relative shrink-0">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`[@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-5`}>
              <path d="M2 3h3l2.4 11.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" />
              <circle cx="9" cy="19.5" r="1.4" />
              <circle cx="17" cy="19.5" r="1.4" />
            </svg>
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-semibold text-white">{count}</span>
          </span>
          <span className={`${isIos ? "hidden" : ""} leading-tight [@media(max-height:520px)]:hidden`}>
            <span className="block text-[15px] font-semibold">Shopping Cart</span>
            <span className="block text-[13px] text-soft">{count} Item · lihat isi</span>
          </span>
        </button>
        <button type="button" onClick={() => !panel && goCheckout()} className={`${isIos ? "!mt-0 !w-full !rounded-lg !px-1 !py-1.5 !text-[10px]" : ""} mt-2.5 w-full rounded-lg bg-black py-2 text-[13px] font-semibold text-white [@media(max-height:520px)]:mt-0 [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:rounded-full [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5 [@media(max-height:520px)]:text-[11px]`}>
          <span className={isIos ? "hidden" : "[@media(max-height:520px)]:hidden"}>Checkout</span>
          <span className={isIos ? "inline" : "hidden [@media(max-height:520px)]:inline"}>Checkout</span>
        </button>
      </div>

      {/* bingkai minimap (isinya digambar Phaser): hanya PC, kanan bawah */}
      <div className="pointer-events-none absolute bottom-[9px] right-[9px] z-10 hidden h-[94px] w-[196px] rounded border-[3px] border-[#9aa0a6] shadow-lg [@media(pointer:fine)]:block" aria-hidden />

      {!panel && (
        <p className={`pointer-events-none absolute inset-x-0 bottom-3 hidden text-center text-[11px] text-white/80 [@media(pointer:fine)]:block`}>
          WASD / panah untuk jalan · dekati rak lalu tekan E
        </p>
      )}

      {/* kontrol HP/tablet */}
      {!panel && (
        <>
          <Joystick onChange={steer} />
          <button
            type="button"
            aria-label="Aksi"
            onClick={() => actionRef.current()}
            className={`absolute bottom-10 right-6 z-10 hidden h-20 w-20 touch-none rounded-full bg-ink text-xl font-bold text-white ring-4 ring-white/70 active:scale-95 [@media(pointer:coarse)]:block [@media(max-height:520px)]:bottom-4 [@media(max-height:520px)]:right-4 [@media(max-height:520px)]:h-16 [@media(max-height:520px)]:w-16 [@media(max-height:520px)]:text-lg`}
          >
            A
          </button>
        </>
      )}

      {panel?.kind === "product" && <ProductModal items={panel.items} start={panel.start} onClose={close} onCheckout={() => goCheckout()} />}
      {panel?.kind === "dj" && <DjPanel music={music.current} onClose={close} onPlay={djPlay} onStop={djStop} />}
      {panel?.kind === "cart" && <CartPanel products={products || []} onClose={close} onCheckout={() => goCheckout()} />}
      {panel?.kind === "quick" && <QuickCheckout onClose={close} />}
      {panel?.kind === "orders" && <OrderStatusPanel onClose={close} />}
      {panel?.kind === "checkout" && <CheckoutPanel onClose={close} />}

      {/* HP/tablet posisi tegak: minta putar ke landscape */}
      <div className="absolute inset-0 z-50 hidden flex-col items-center justify-center gap-5 bg-[#111] px-8 text-center text-white [@media(pointer:coarse)_and_(orientation:portrait)]:flex">
        <svg width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="animate-pulse">
          <rect x="6" y="2.5" width="12" height="19" rx="2" transform="rotate(90 12 12)" />
          <path d="M3.5 7.5v-2a2 2 0 0 1 2-2h2" />
          <path d="m6 1.5-1.5 2L6 5.5" />
        </svg>
        <p className="font-heading text-xl uppercase tracking-wide">Putar ke mode landscape</p>
        <p className="max-w-xs text-sm text-white/70">Toko virtual lebih nyaman dimainkan dengan layar mendatar. Putar HP atau tabletmu, lalu matikan kunci rotasi layar jika belum berputar. Di iPhone, untuk layar penuh: ketuk Bagikan → Tambah ke Layar Utama, lalu buka dari ikonnya.</p>
        <Link href="/" className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] underline">Kembali ke toko biasa</Link>
      </div>

      {!loaded && <LoadingScreen pct={pct} done={pct >= 100} />}
    </div>
  );
}

// Joystick analog melayang: sentuh di mana saja di sisi kiri layar, pangkalnya muncul di jari. Penuh kecepatan di 70% jari-jari.
function Joystick({ onChange }) {
  const base = useRef(null);
  const knob = useRef(null);
  const st = useRef({ id: null, x: 0, y: 0 });
  const R = 56;

  const park = () => {
    const el = base.current;
    if (!el) return;
    const h = window.innerHeight;
    el.style.transform = `translate(${Math.round(Math.min(95, window.innerWidth * 0.12))}px, ${Math.round(h - 95)}px) translate(-50%, -50%)`;
    el.style.opacity = "0.5";
    knob.current.style.transform = "translate(0px, 0px)";
  };
  useEffect(() => {
    park();
    window.addEventListener("resize", park);
    return () => window.removeEventListener("resize", park);
  }, []);

  function move(e) {
    let dx = e.clientX - st.current.x;
    let dy = e.clientY - st.current.y;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    const k = Math.min(1, Math.hypot(dx, dy) / (R * 0.7)); // 70% jari-jari sudah kecepatan penuh
    const m = Math.hypot(dx, dy) || 1;
    onChange((dx / m) * k, (dy / m) * k);
  }
  function reset() {
    st.current.id = null;
    park();
    onChange(0, 0);
  }
  function end(e) {
    if (e.pointerId === st.current.id) reset();
  }
  // Jari terlepas di luar elemen / layar kehilangan fokus: pastikan karakter berhenti, tidak jalan sendiri
  useEffect(() => {
    const up = (e) => (e.pointerId === undefined || e.pointerId === st.current.id) && st.current.id !== null && reset();
    const touchEnd = (e) => e.touches.length === 0 && st.current.id !== null && reset();
    const stop = () => st.current.id !== null && reset();
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("touchend", touchEnd);
    window.addEventListener("touchcancel", touchEnd);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);

  return (
    <div
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        st.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        base.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
        base.current.style.opacity = "1";
      }}
      onPointerMove={(e) => e.pointerId === st.current.id && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(e) => e.preventDefault()}
      className="absolute bottom-0 left-0 top-14 z-[5] hidden w-[45%] touch-none [@media(pointer:coarse)]:block"
      aria-label="Joystick"
    >
      <div ref={base} className="pointer-events-none absolute left-0 top-0 h-32 w-32 rounded-full bg-white/25 opacity-50 ring-2 ring-white/50 will-change-transform">
        <div ref={knob} className="absolute left-1/2 top-1/2 -ml-7 -mt-7 h-14 w-14 rounded-full bg-white/90 shadow-lg ring-2 ring-black/20 will-change-transform" />
      </div>
    </div>
  );
}

function Overlay({ children }) {
  return <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#1a1a1a] px-6 text-center text-sm text-white/80">{children}</div>;
}
