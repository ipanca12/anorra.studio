// Pengaturan tampilan foto produk.
//   fit: "cover"   -> foto memenuhi bingkai (tepi bisa terpotong)
//        "contain" -> seluruh foto terlihat (cocok untuk size chart / tabel ukuran)
//   pos: "top" | "center" | "bottom" -> bagian foto yang diprioritaskan saat mode "cover"
const POSITIONS = { top: "50% 0%", center: "50% 50%", bottom: "50% 100%" };

export function imageFitProps(setting) {
  const fit = setting?.fit === "contain" ? "contain" : "cover";
  const pos = POSITIONS[setting?.pos] ? setting.pos : "center";
  return {
    className: fit === "contain" ? "object-contain" : "object-cover",
    style: { objectPosition: POSITIONS[pos] },
  };
}

export function isDefaultFit(setting) {
  return (setting?.fit || "cover") === "cover" && (setting?.pos || "center") === "center";
}
