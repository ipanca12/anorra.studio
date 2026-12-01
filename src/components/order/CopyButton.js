"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "Salin" }) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="border border-line px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] hover:border-ink hover:bg-ink hover:text-white"
    >
      {done ? "Tersalin ✓" : label}
    </button>
  );
}
