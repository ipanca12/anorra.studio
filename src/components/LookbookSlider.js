"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

// Tampil 3 foto sekaligus; kalau lebih dari 3, bisa digeser (jari) atau pakai tombol panah.
export default function LookbookSlider({ photos, fallbackAlt }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ prev: false, next: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({ prev: el.scrollLeft > 4, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update, photos.length]);

  const slide = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth, behavior: "smooth" });

  const arrow =
    "absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl shadow-lg hover:bg-white";

  return (
    <div className="relative">
      <div ref={ref} onScroll={update} role="region" aria-label="Foto lookbook" className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto sm:gap-5">
        {photos.map((p) => (
          <div
            key={p.id}
            className="relative aspect-[5/8] shrink-0 basis-[calc((100%_-_1.5rem)/3)] snap-start overflow-hidden rounded-2xl bg-[#E5E5E5] sm:basis-[calc((100%_-_2.5rem)/3)]"
          >
            <Image
              src={p.image_url}
              alt={p.alt || fallbackAlt}
              fill
              sizes="(min-width: 1100px) 350px, 33vw"
              className="object-cover"
              style={{ objectPosition: "50% 30%" }}
            />
          </div>
        ))}
      </div>
      {edge.prev && (
        <button type="button" onClick={() => slide(-1)} aria-label="Foto sebelumnya" className={`${arrow} left-2`}>
          ‹
        </button>
      )}
      {edge.next && (
        <button type="button" onClick={() => slide(1)} aria-label="Foto berikutnya" className={`${arrow} right-2`}>
          ›
        </button>
      )}
    </div>
  );
}
