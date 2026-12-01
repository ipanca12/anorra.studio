import Image from "next/image";
import { BRAND_NAME, LOGO_LAYERS, LOGO_SIZE } from "@/lib/config";

// Logo bergerak: tiap bentuk logo adalah gambar terpisah yang ditumpuk, lalu dianimasikan lewat CSS
// (lihat .logo-a/.logo-b/.logo-c di globals.css). Animasi berhenti otomatis bila pengguna
// mengaktifkan "kurangi gerakan" di perangkatnya.
export default function AnimatedLogo({ className = "h-8 sm:h-10", priority = false }) {
  return (
    <span
      role="img"
      aria-label={BRAND_NAME}
      className={`logo relative inline-block ${className}`}
      style={{ aspectRatio: `${LOGO_SIZE.width} / ${LOGO_SIZE.height}` }}
    >
      {LOGO_LAYERS.map((layer, i) => (
        <Image
          key={layer.src}
          src={layer.src}
          alt=""
          aria-hidden="true"
          width={LOGO_SIZE.width}
          height={LOGO_SIZE.height}
          priority={priority}
          draggable={false}
          className={`logo-layer logo-${layer.motion} absolute inset-0 h-full w-full`}
          style={{ "--origin": layer.origin, "--delay": `${i * 0.09}s` }}
        />
      ))}
    </span>
  );
}
