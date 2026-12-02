// Layar muat toko: gambar /game/loading-bg.jpg + bar progres asli (lebar gambar dipaskan seperti "cover", bar mengikuti gambar).
export default function LoadingScreen({ pct = 0, done = false }) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div
      className="absolute inset-0 z-[80] overflow-hidden bg-[#0d0e17] transition-opacity duration-500"
      style={{ opacity: done ? 0 : 1, pointerEvents: done ? "none" : "auto" }}
      role="status"
      aria-label={`Memuat toko ${p}%`}
    >
      <div className="absolute left-1/2 top-1/2 aspect-[1214/676] w-[max(100vw,calc(100dvh*1.7959))] -translate-x-1/2 -translate-y-1/2 [container-type:inline-size]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/game/loading-bg.jpg" alt="" className="h-full w-full select-none" draggable={false} />
        <div className="absolute flex items-center gap-[2.2cqw] rounded-full border-[0.25cqw] border-white px-[1.6cqw]" style={{ left: "26.4%", top: "68.9%", width: "46%", height: "10.65%" }}>
          <div className="h-[56%] flex-1 overflow-hidden rounded-full">
            <div
              className="h-full transition-[width] duration-300 ease-out"
              style={{ width: `${p}%`, background: "repeating-linear-gradient(110deg,#fff 0 1.3cqw,transparent 1.3cqw 2.1cqw)" }}
            />
          </div>
          <span className="w-[6.2cqw] shrink-0 text-right font-mono text-[2.6cqw] font-bold leading-none text-white">{p}%</span>
        </div>
        <p className="absolute left-0 w-full text-center font-mono text-[2.5cqw] font-bold leading-none tracking-[0.35cqw] text-white" style={{ top: "84.6%" }}>
          Loading ...
        </p>
      </div>
    </div>
  );
}
