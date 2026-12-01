"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { formatIDR, isSoldOut } from "@/lib/format";
import { imageFitProps } from "@/lib/imageFit";

const PAGE_SIZE = 8;
const pad = (n) => String(n).padStart(2, "0");
const photosOf = (p) => (p.images?.length ? p.images : p.image_url ? [p.image_url] : []);

function Sparkle({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`absolute text-ink ${className}`} fill="currentColor">
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0z" />
    </svg>
  );
}

function BentoCard({ product, big = false }) {
  const photos = photosOf(product);
  const slider = useRef(null);
  const [idx, setIdx] = useState(0);
  const soldOut = isSoldOut(product.sizes_stock);
  const href = `/produk/${product.slug}`;
  const hasDiscount = product.compare_price > product.price;

  const goTo = useCallback((n) => {
    const el = slider.current;
    if (el) el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  }, []);
  const onScroll = () => {
    const el = slider.current;
    if (el && el.clientWidth) setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };
  const step = (d) => goTo((idx + d + photos.length) % photos.length);

  return (
    <article
      className={`relative overflow-hidden bg-gradient-to-br from-[#F0F0F0] to-[#D8D8D8] shadow-[0_10px_24px_rgba(0,0,0,0.12)] ${
        big ? "rounded-[22px]" : "rounded-[18px]"
      }`}
    >
      {big && (
        <>
          <span aria-hidden="true" className="absolute -left-12 -top-6 h-44 w-44 rounded-full bg-black/[0.05]" />
          <span aria-hidden="true" className="absolute -bottom-16 -right-10 h-52 w-52 rounded-full bg-black/[0.06]" />
        </>
      )}

      <div className={big ? "relative px-10 pb-6 pt-8 sm:px-16" : "relative p-3 pb-4 sm:p-4"}>
        {/* Foto: bisa digeser dengan jari (mengikuti gerakan jari), atau lewat panah/titik */}
        <div className={`relative w-full ${big ? "aspect-[4/3]" : "aspect-[4/5]"}`}>
          {photos.length > 0 ? (
            <div
              ref={slider}
              onScroll={onScroll}
              className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto"
            >
              {photos.map((src, n) => {
                const setting = product.image_settings?.[src];
                const fit = setting ? imageFitProps(setting) : { className: "object-contain", style: undefined };
                return (
                  <Link key={src} href={href} aria-label={product.name} tabIndex={n === idx ? 0 : -1} className="relative block h-full w-full shrink-0 snap-center">
                    <Image
                      src={src}
                      alt={photos.length > 1 ? `${product.name} - foto ${n + 1}` : product.name}
                      fill
                      sizes={big ? "(min-width: 768px) 520px, 60vw" : "(min-width: 768px) 260px, 30vw"}
                      className={`${fit.className} ${soldOut ? "opacity-30 grayscale" : ""}`}
                      style={fit.style}
                      draggable={false}
                    />
                  </Link>
                );
              })}
            </div>
          ) : (
            <Link href={href} aria-label={product.name} className="block h-full w-full" />
          )}
          {soldOut && (
            <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] whitespace-nowrap rounded-xl bg-white/70 px-3 py-1.5 text-[13px] font-extrabold uppercase tracking-wide text-ink shadow-lg backdrop-blur-sm sm:px-5 sm:py-2 sm:text-[17px]">
              Sold Out
            </span>
          )}
        </div>

        {!big && photos.length > 1 && (
          <div className="mt-2 flex justify-center gap-1.5" role="group" aria-label={`Foto ${product.name}`}>
            {photos.map((src, n) => (
              <button
                key={src}
                type="button"
                onClick={() => goTo(n)}
                aria-label={`Lihat foto ${n + 1}`}
                aria-current={n === idx}
                className={`h-2.5 w-2.5 rounded-full ${n === idx ? "bg-ink" : "bg-black/25"}`}
              />
            ))}
          </div>
        )}

        <div className="mt-2 text-center">
          <h3 className={`${big ? "text-[clamp(1.05rem,2.8vw,1.5rem)]" : "text-[13px] sm:text-[16px]"} leading-snug ${soldOut ? "text-black/40" : ""}`}>
            <Link href={href} className="hover:underline underline-offset-4">
              {product.name}
            </Link>
          </h3>
          {!soldOut && (
            <div className="mt-2">
              {hasDiscount && (
                <s className="mb-1 block text-[10px] tabular-nums text-black/50 min-[400px]:text-[11px] sm:text-[13px]">{formatIDR(product.compare_price)}</s>
              )}
              <span className="inline-block whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white min-[400px]:px-3.5 min-[400px]:text-[11px] sm:text-[13px]">
                {formatIDR(product.price)}
              </span>
            </div>
          )}
        </div>

        {big && photos.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Foto sebelumnya" className="absolute left-3 top-[38%] flex h-9 w-9 items-center justify-center rounded-lg bg-white/85 text-lg shadow hover:bg-white">
              ‹
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Foto berikutnya" className="absolute right-3 top-[38%] flex h-9 w-9 items-center justify-center rounded-lg bg-white/85 text-lg shadow hover:bg-white">
              ›
            </button>
          </>
        )}
      </div>
    </article>
  );
}

// Satu halaman bento: kartu besar + 2x2 di kiri, tiga kartu bertingkat di kanan
function BentoPage({ items }) {
  const [big, r1, l1, l2, r2, l3, l4, r3] = items;
  const left = [l1, l2, l3, l4].filter(Boolean);
  const right = [r1, r2, r3].filter(Boolean);
  return (
    <div className="grid grid-cols-3 items-start gap-3 sm:gap-5">
      <div className="col-span-2 flex min-w-0 flex-col gap-3 sm:gap-5">
        {big && <BentoCard product={big} big />}
        {left.length > 0 && (
          <div className="grid grid-cols-2 items-start gap-3 sm:gap-5">
            {left.map((p) => (
              <BentoCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
      {right.length > 0 && (
        <div className="flex min-w-0 flex-col gap-3 sm:gap-5">
          {right.map((p) => (
            <BentoCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductBento({ products, error = false }) {
  const scroller = useRef(null);
  const [current, setCurrent] = useState(0);

  const pages = [];
  for (let n = 0; n < products.length; n += PAGE_SIZE) pages.push(products.slice(n, n + PAGE_SIZE));

  const goTo = (n) => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: Math.max(0, Math.min(pages.length - 1, n)) * el.clientWidth, behavior: "smooth" });
  };
  const onScroll = () => {
    const el = scroller.current;
    if (el && el.clientWidth) setCurrent(Math.round(el.scrollLeft / el.clientWidth));
  };

  if (error) {
    return <p className="px-6 py-16 text-center text-mute">Produk belum bisa dimuat. Periksa konfigurasi Supabase lalu muat ulang halaman.</p>;
  }
  if (products.length === 0) {
    return <p className="px-6 py-16 text-center text-mute">Belum ada produk.</p>;
  }

  return (
    <section aria-label="Produk terbaru" className="relative mx-auto max-w-[1100px] px-4 sm:px-6">
      <Sparkle className="left-1 top-[50%] z-10 h-5 w-5 sm:-left-2 sm:h-6 sm:w-6" />
      <Sparkle className="right-1 top-[36%] z-10 h-6 w-6 sm:-right-3 sm:h-8 sm:w-8" />

      {/* Halaman produk: geser dengan jari seperti slide, atau pakai tombol panah di bawah */}
      <div
        ref={scroller}
        onScroll={onScroll}
        role="region"
        aria-roledescription="carousel"
        aria-label="Halaman produk"
        className="no-scrollbar -mx-1 flex snap-x snap-mandatory items-start overflow-x-auto px-1 pb-8"
      >
        {pages.map((items, pi) => (
          <div key={pi} role="group" aria-label={`Halaman ${pi + 1} dari ${pages.length}`} className="w-full shrink-0 snap-center px-1">
            <BentoPage items={items} />
          </div>
        ))}
      </div>

      {pages.length > 1 && (
        <div className="mt-1 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="Halaman sebelumnya"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-ink text-xl transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
          >
            ‹
          </button>
          <span aria-live="polite" className="font-heading text-[15px] tabular-nums">
            {pad(current + 1)}/{pad(pages.length)}
          </span>
          <button
            type="button"
            onClick={() => goTo(current + 1)}
            disabled={current === pages.length - 1}
            aria-label="Halaman berikutnya"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-ink text-xl transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
}
