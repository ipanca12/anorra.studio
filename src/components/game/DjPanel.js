"use client";

import { useEffect, useState } from "react";

// Meja DJ: pilih lagu, putar / hentikan, atur volume.
export default function DjPanel({ music, onClose, onPlay, onStop }) {
  const [, tick] = useState(0);
  const tracks = music.tracks;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [music, onClose]);

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 landscape:items-center landscape:justify-start landscape:bg-transparent landscape:pl-3 sm:landscape:pl-[6%]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Meja DJ" onClick={(e) => e.stopPropagation()} className="max-h-[94dvh] w-full overflow-y-auto rounded-t-3xl bg-[#f6f6f6] p-5 text-ink shadow-2xl landscape:max-w-[360px] landscape:rounded-3xl [@media(max-height:520px)]:p-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold uppercase tracking-[0.12em]">🎧 Meja DJ</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="text-xl leading-none">✕</button>
        </div>
        <ul className="space-y-1.5">
          {tracks.map((t, i) => {
            const on = music.current === i;
            return (
              <li key={t.name}>
                <button type="button" onClick={() => { onPlay(i); tick((n) => n + 1); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium ${on ? "bg-black text-white" : "bg-white shadow-sm"}`}>
                  <span>{on ? "♪" : "▶"}</span>
                  <span className="flex-1">{t.name}</span>
                  {on && <span className="text-[10px] uppercase tracking-wider opacity-70">Diputar</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => { onStop(); tick((n) => n + 1); }} className="rounded-lg border border-black/20 px-3 py-2 text-[12px] font-semibold uppercase tracking-wider">
            ■ Berhenti
          </button>
          <label className="flex flex-1 items-center gap-2 text-[12px]">
            🔊
            <input type="range" min="0" max="1" step="0.05" defaultValue={music.volume} onChange={(e) => music.setVolume(Number(e.target.value))} className="w-full accent-black" />
          </label>
        </div>
      </div>
    </div>
  );
}
