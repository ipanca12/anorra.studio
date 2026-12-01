// Grafik batang sederhana (tanpa library). Data lengkap juga tersedia di tabel di halaman dashboard.
function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * p;
}

export default function BarChart({ data, formatValue, formatAxis, ariaLabel }) {
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [max, max / 2, 0];

  return (
    <div role="img" aria-label={ariaLabel} className="flex">
      <div className="relative mr-3 h-[220px] w-12 shrink-0 text-right text-[10px] text-soft">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>
            {formatAxis(t)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative h-[220px]">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-3">
            {data.map((d) => {
              const pct = (d.value / max) * 100;
              return (
                <div key={d.key} className="group flex h-full flex-1 items-end justify-center">
                  <div
                    className={`relative w-full max-w-[44px] transition-colors ${
                      d.current ? "bg-ink" : "bg-soft/50 group-hover:bg-ink"
                    }`}
                    style={{ height: d.value > 0 ? `${Math.max(pct, 1.5)}%` : "0" }}
                  >
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap bg-ink px-2 py-1 text-[11px] text-inkfg group-hover:block">
                      {d.fullLabel}: {formatValue(d.value)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex gap-1.5 sm:gap-3">
          {data.map((d) => (
            <span key={d.key} className={`flex-1 text-center text-[10px] ${d.current ? "font-bold text-ink" : "text-soft"}`}>
              {d.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
