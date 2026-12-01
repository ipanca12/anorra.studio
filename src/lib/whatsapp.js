// "0812-3456-7890" -> "6281234567890"
export function waNumber(raw) {
  return String(raw || "").replace(/\D/g, "").replace(/^0/, "62");
}

export function waUrl(raw, text = "") {
  const base = `https://wa.me/${waNumber(raw)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
