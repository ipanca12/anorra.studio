"use client";
/* eslint-disable @next/next/no-img-element */

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { imageFitProps } from "@/lib/imageFit";

function Arrow({ dir, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "Foto sebelumnya" : "Foto berikutnya"}
      className={`absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/90 text-lg shadow hover:bg-white sm:h-10 sm:w-10 ${
        dir === "prev" ? "left-2 sm:left-3" : "right-2 sm:right-3"
      }`}
    >
      {dir === "prev" ? "‹" : "›"}
    </button>
  );
}

// Tampilan layar penuh: ketuk/klik foto untuk zoom, geser untuk pindah foto, Esc untuk menutup.
function Lightbox({ images, start, name, onClose }) {
  const count = images.length;
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const boxRef = useRef(null);
  const closeRef = useRef(null);
  const touch = useRef(null);

  const go = useCallback(
    (d) => {
      setZoom(false);
      setI((n) => (n + d + count) % count);
    },
    [count]
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (count > 1 && e.key === "ArrowLeft") go(-1);
      else if (count > 1 && e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, count, go]);

  // saat zoom, mulai dari bagian tengah foto
  useEffect(() => {
    const el = boxRef.current;
    if (zoom && el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
  }, [zoom, i]);

  const onTouchStart = (e) => {
    touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };
  const onTouchEnd = (e) => {
    const s = touch.current;
    touch.current = null;
    if (!s || zoom || count < 2) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };

  const btn = "flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/30";

  return (
    <div role="dialog" aria-modal="true" aria-label={`Foto ${name}`} className="fixed inset-0 z-[300] flex flex-col bg-black/95 text-white">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm tabular-nums" aria-live="polite">
          {i + 1} / {count}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => setZoom((z) => !z)} aria-label={zoom ? "Perkecil" : "Perbesar"} className={btn}>
            {zoom ? "−" : "+"}
          </button>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Tutup" className={btn}>
            ×
          </button>
        </div>
      </div>

      <div ref={boxRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className="relative min-h-0 flex-1 overflow-auto">
        <div className={zoom ? "" : "flex h-full w-full items-center justify-center p-2"}>
          <img
            src={images[i]}
            alt={`${name} - foto ${i + 1}`}
            draggable={false}
            onClick={() => setZoom((z) => !z)}
            className={zoom ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain"}
            style={zoom ? { width: "220%" } : undefined}
          />
        </div>
      </div>

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Foto sebelumnya" className={`${btn} absolute left-3 top-1/2 -translate-y-1/2`}>
            ‹
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Foto berikutnya" className={`${btn} absolute right-3 top-1/2 -translate-y-1/2`}>
            ›
          </button>
        </>
      )}
      <p className="px-4 py-3 text-center text-[12px] text-white/60">{zoom ? "Geser untuk melihat bagian lain · ketuk untuk memperkecil" : "Ketuk foto untuk memperbesar"}</p>
    </div>
  );
}

// Geser (swipe) di HP, panah & thumbnail di desktop. Memakai scroll-snap bawaan browser.
export default function ProductGallery({ images, name, overlay, settings = {} }) {
  const scroller = useRef(null);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(null); // indeks foto yang dibuka, atau null
  const count = images.length;

  const goTo = useCallback(
    (i) => {
      const el = scroller.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(count - 1, i));
      el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    },
    [count]
  );

  function onScroll() {
    const el = scroller.current;
    if (el && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }

  function onKeyDown(e) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(index + 1);
    }
  }

  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <div className="relative aspect-[4/5] overflow-hidden bg-wash">
        {count === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[#bbb]">Foto belum tersedia</div>
        ) : (
          <div
            ref={scroller}
            onScroll={onScroll}
            onKeyDown={onKeyDown}
            tabIndex={count > 1 ? 0 : -1}
            role="region"
            aria-roledescription="carousel"
            aria-label={`Foto ${name}`}
            className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          >
            {images.map((src, i) => (
              <div key={src} className="relative h-full w-full shrink-0 snap-center bg-white" aria-label={`Foto ${i + 1} dari ${count}`}>
                <Image
                  src={src}
                  alt={count > 1 ? `${name} - foto ${i + 1}` : name}
                  fill
                  priority={i === 0}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className={imageFitProps(settings[src]).className}
                  style={imageFitProps(settings[src]).style}
                />
                <button type="button" onClick={() => setLightbox(i)} aria-label={`Perbesar foto ${i + 1}`} className="absolute inset-0 cursor-zoom-in" />
              </div>
            ))}
          </div>
        )}

        {overlay}

        {count > 0 && (
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-1.5 bg-ink/80 px-2.5 py-1 text-[11px] font-medium text-white">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5" strokeLinecap="round" />
            </svg>
            Perbesar
          </span>
        )}

        {count > 1 && (
          <>
            {index > 0 && <Arrow dir="prev" onClick={() => goTo(index - 1)} />}
            {index < count - 1 && <Arrow dir="next" onClick={() => goTo(index + 1)} />}
            <span className="absolute bottom-3 right-3 z-10 bg-ink/80 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="no-scrollbar mt-3 hidden gap-2 overflow-x-auto sm:flex" role="group" aria-label="Pilih foto">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Lihat foto ${i + 1}`}
              aria-current={i === index}
              className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden border-2 transition-colors ${
                i === index ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightbox !== null && <Lightbox images={images} start={lightbox} name={name} onClose={() => setLightbox(null)} />}
    </div>
  );
}
