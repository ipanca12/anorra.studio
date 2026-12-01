const STEPS = ["Keranjang", "Pengiriman", "Pembayaran"];

export default function CheckoutSteps({ current = 1 }) {
  return (
    <ol
      className="mb-12 flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.1em] sm:gap-5"
      aria-label="Langkah pembelian"
    >
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className={`flex items-center gap-3 sm:gap-5 ${active || done ? "text-ink" : "text-[#bbb]"}`} aria-current={active ? "step" : undefined}>
            <span className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                  active || done ? "bg-ink text-white" : "border border-line"
                }`}
              >
                {done ? "✓" : n}
              </span>
              <span className="hidden sm:inline">{label}</span>
            </span>
            {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px w-6 bg-line sm:w-10" />}
          </li>
        );
      })}
    </ol>
  );
}
