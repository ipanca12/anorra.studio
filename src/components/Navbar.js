"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { BRAND_NAME, LOGO_IMAGE, LOGO_LAYERS, LOGO_SIZE } from "@/lib/config";
import AnimatedLogo from "@/components/AnimatedLogo";

// Isi menu garis tiga (HP) dan menu di layar lebar
const MENU = [
  { href: "/", label: "Home" },
  { href: "/koleksi", label: "Shop" },
  { href: "/#lookbook", label: "Collections" },
  { href: "/cek-pesanan", label: "Cek Pesanan" },
];

const iconProps = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, "aria-hidden": true };

function SearchIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" strokeLinecap="round" />
    </svg>
  );
}
function BagIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 8h14l-1 12H6L5 8z" strokeLinejoin="round" />
      <path d="M9 8V6.5a3 3 0 016 0V8" />
    </svg>
  );
}

// Logo bergerak bila LOGO_LAYERS terisi; selain itu gambar diam, atau tulisan nama brand
function Logo({ className, priority }) {
  if (LOGO_LAYERS?.length) return <AnimatedLogo className={className} priority={priority} />;
  if (LOGO_IMAGE) {
    return <Image src={LOGO_IMAGE} alt={BRAND_NAME} width={LOGO_SIZE.width} height={LOGO_SIZE.height} priority={priority} className={`${className} w-auto`} />;
  }
  return <span className="whitespace-nowrap font-display text-[24px] leading-none sm:text-[30px]">{BRAND_NAME}</span>;
}

export default function Navbar() {
  const { count, ready } = useCart();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const total = ready ? count : 0;

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-[100] border-b border-black/10 bg-white/95 backdrop-blur">
        <nav aria-label="Navigasi utama" className="mx-auto grid h-16 max-w-[1100px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:h-[72px] sm:px-8">
          <div className="flex items-center">
            <button type="button" className="-ml-1 p-2 md:hidden" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
              <span className="block h-[2px] w-[22px] bg-ink" />
              <span className="my-[5px] block h-[2px] w-[22px] bg-ink" />
              <span className="block h-[2px] w-[22px] bg-ink" />
            </button>
            <div className="hidden items-center gap-8 md:flex">
              {MENU.map((n) => (
                <Link key={n.label} href={n.href} className="text-[15px] font-bold uppercase tracking-[0.02em] hover:opacity-60">
                  {n.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Logo selalu di tengah (HP: tepat di antara garis tiga dan keranjang) */}
          <Link href="/" aria-label={`${BRAND_NAME} - beranda`} className="justify-self-center">
            <Logo className="h-8 sm:h-10" priority />
          </Link>

          <div className="flex items-center justify-end gap-5">
            <Link href="/koleksi#cari" aria-label="Cari produk" className="hidden hover:opacity-60 md:block">
              <SearchIcon />
            </Link>
            <Link href="/keranjang" aria-label={`Keranjang, ${total} item`} className="relative p-1 hover:opacity-60">
              <BagIcon />
              <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-white">
                {total}
              </span>
            </Link>
          </div>
        </nav>
      </header>

      {/* Menu garis tiga: meluncur dari kiri */}
      <div
        className={`fixed inset-0 z-[200] flex flex-col bg-white text-ink transition-[transform,visibility] duration-[350ms] ease-[cubic-bezier(0.4,0,0.2,1)] md:hidden ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
        aria-hidden={!open}
      >
        <div className="flex h-16 items-center justify-between border-b border-black/10 px-4">
          <Logo className="h-8" />
          <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="p-2 text-3xl leading-none">
            ×
          </button>
        </div>
        <ul className="flex flex-col px-4 py-4">
          {MENU.map((n) => (
            <li key={n.label} className="border-b border-black/10">
              <Link href={n.href} onClick={() => setOpen(false)} className="block py-5 font-heading text-[28px] font-bold uppercase tracking-[0.02em]">
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
