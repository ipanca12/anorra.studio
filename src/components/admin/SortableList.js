"use client";

import { useCallback, useRef, useState } from "react";

// Daftar yang urutannya bisa diubah dengan menggeser "pegangan" (mouse maupun jari).
//   items, getKey      : data & fungsi kunci unik (definisikan di luar komponen agar stabil)
//   onChange(newItems) : dipanggil langsung saat urutan berubah selama digeser
//   onEnd(newItems)    : dipanggil sekali saat geseran dilepas (untuk menyimpan)
//   renderItem(item, index, { liProps, handleProps, dragging }) : kembalikan <li {...liProps}> ...
export default function SortableList({ items, getKey, onChange, onEnd, className, renderItem, footer }) {
  const listRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const callbacks = useRef({ onChange, onEnd });
  callbacks.current = { onChange, onEnd };
  const [draggingKey, setDraggingKey] = useState(null);

  const startDrag = useCallback(
    (e, key) => {
      if (e.button !== undefined && e.button !== 0) return;
      const drag = { key, x: e.clientX, y: e.clientY, active: false };

      const move = (ev) => {
        if (!drag.active) {
          if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 6) return;
          drag.active = true;
          setDraggingKey(key);
        }
        if (ev.cancelable) ev.preventDefault();

        const nodes = Array.from(listRef.current?.querySelectorAll("[data-sort-key]") || []);
        const domKeys = nodes.map((n) => n.dataset.sortKey);
        const dataKeys = itemsRef.current.map((it) => String(getKey(it)));
        if (domKeys.join("|") !== dataKeys.join("|")) return; // tunggu render selesai

        let target = -1;
        nodes.forEach((n, idx) => {
          const r = n.getBoundingClientRect();
          if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) target = idx;
        });
        const from = dataKeys.indexOf(String(key));
        if (target < 0 || from < 0 || target === from) return;

        const next = [...itemsRef.current];
        const [moved] = next.splice(from, 1);
        next.splice(target, 0, moved);
        itemsRef.current = next;
        callbacks.current.onChange?.(next);
      };

      const end = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        setDraggingKey(null);
        if (drag.active) callbacks.current.onEnd?.(itemsRef.current);
      };

      window.addEventListener("pointermove", move, { passive: false });
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    },
    [getKey]
  );

  return (
    <ul ref={listRef} className={className}>
      {items.map((item, i) => {
        const key = getKey(item);
        return renderItem(item, i, {
          liProps: { "data-sort-key": String(key) },
          handleProps: {
            type: "button",
            onPointerDown: (e) => startDrag(e, key),
            style: { touchAction: "none", cursor: "grab" },
            "aria-label": "Tahan dan geser untuk mengurutkan",
            title: "Tahan dan geser untuk mengurutkan",
          },
          dragging: String(draggingKey) === String(key),
        });
      })}
      {footer}
    </ul>
  );
}

export function GripIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.8" />
      <circle cx="15" cy="6" r="1.8" />
      <circle cx="9" cy="12" r="1.8" />
      <circle cx="15" cy="12" r="1.8" />
      <circle cx="9" cy="18" r="1.8" />
      <circle cx="15" cy="18" r="1.8" />
    </svg>
  );
}
