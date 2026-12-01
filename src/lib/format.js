export function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

// Sold out jika stok semua ukuran 0 (atau kosong)
export function isSoldOut(sizesStock) {
  const stocks = Object.values(sizesStock || {});
  return stocks.length === 0 || stocks.every((n) => Number(n) <= 0);
}

// Persentase diskon dari harga coret (compare_price) ke harga jual; 0 jika tidak ada diskon
export function discountPercent(price, comparePrice) {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round((1 - price / comparePrice) * 100);
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 1250000 -> "1,3 jt", 2500000000 -> "2,5 M" (untuk sumbu grafik)
export function formatCompactRupiah(value) {
  const n = Number(value) || 0;
  const trim = (x) => x.toFixed(1).replace(".", ",").replace(/,0$/, "");
  if (n >= 1e9) return `${trim(n / 1e9)} M`;
  if (n >= 1e6) return `${trim(n / 1e6)} jt`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} rb`;
  return String(Math.round(n));
}

// 950 -> "950", 1250 -> "1,2rb"
export function formatSoldCount(n) {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  return `${(v / 1000).toFixed(1).replace(".", ",").replace(/,0$/, "")}rb`;
}

// 449000 -> "IDR 449.000"
export function formatIDR(value) {
  return `IDR ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value ?? 0)}`;
}
