"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const CartContext = createContext(null);
const STORAGE_KEY = "cart:v1";

// Bentuk item: { key, productId, slug, name, price, weight, image_url, size, qty, maxStock, unavailable? }
export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  const synced = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setItems(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  // Samakan keranjang dengan data terbaru di database (harga, stok, produk diarsipkan/dihapus)
  const syncItems = useCallback(
    (rows) =>
      setItems((prev) => {
        const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
        return prev.map((i) => {
          const row = byId[i.productId];
          if (!row || !row.is_active) return { ...i, maxStock: 0, unavailable: true };
          const stock = Number(row.sizes_stock?.[i.size] ?? 0);
          return {
            ...i,
            name: row.name,
            slug: row.slug,
            price: row.price,
            weight: row.weight ?? i.weight,
            image_url: row.image_url,
            maxStock: stock,
            unavailable: stock <= 0,
            qty: stock > 0 ? Math.min(i.qty, stock) : i.qty,
          };
        });
      }),
    []
  );

  // Sekali saja setelah keranjang terbaca dari browser
  useEffect(() => {
    if (!ready || synced.current || items.length === 0) return;
    synced.current = true;
    const ids = [...new Set(items.map((i) => i.productId))];
    supabase
      .from("products")
      .select("id, name, slug, price, weight, image_url, sizes_stock, is_active")
      .in("id", ids)
      .then(({ data, error }) => {
        if (!error && data) syncItems(data);
      });
  }, [ready, items, syncItems]);

  const value = useMemo(() => {
    const addItem = (item) =>
      setItems((prev) => {
        const key = `${item.productId}-${item.size}`;
        const found = prev.find((i) => i.key === key);
        if (found) {
          return prev.map((i) =>
            i.key === key
              ? {
                  ...i,
                  price: item.price,
                  maxStock: item.maxStock,
                  unavailable: false,
                  qty: Math.min(i.qty + (item.qty || 1), item.maxStock),
                }
              : i
          );
        }
        return [...prev, { ...item, key, qty: Math.min(item.qty || 1, item.maxStock) }];
      });

    const setQty = (key, qty) =>
      setItems((prev) =>
        prev.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(qty, i.maxStock || 1)) } : i))
      );

    const removeItem = (key) => setItems((prev) => prev.filter((i) => i.key !== key));
    const clear = () => setItems([]);

    return {
      items,
      ready,
      addItem,
      setQty,
      removeItem,
      clear,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.qty, 0),
      totalWeight: items.reduce((n, i) => n + (i.weight || 300) * i.qty, 0),
    };
  }, [items, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipakai di dalam <CartProvider>");
  return ctx;
}
