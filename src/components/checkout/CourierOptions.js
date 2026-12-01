export default function CourierOptions({ destinationChosen, options, loading, error, selectedKey, onSelect }) {
  if (!destinationChosen) {
    return <p className="border border-dashed border-line px-4 py-5 text-[13px] text-soft">Pilih lokasi tujuan dulu untuk melihat tarif ongkir.</p>;
  }
  if (loading) return <p className="px-1 py-3 text-[13px] text-soft" aria-live="polite">Menghitung ongkir…</p>;
  if (error) return <p role="alert" className="text-[13px] text-sale">{error}</p>;

  return (
    <fieldset>
      <legend className="sr-only">Pilih kurir dan layanan</legend>
      <div className="space-y-2">
        {options.map((o) => {
          const selected = selectedKey === o.key;
          return (
            <label
              key={o.key}
              className={`flex cursor-pointer items-center gap-4 border px-4 py-3.5 transition-colors ${
                selected ? "border-ink bg-wash" : "border-line hover:border-ink"
              }`}
            >
              <input
                type="radio"
                name="courier"
                value={o.key}
                checked={selected}
                onChange={() => onSelect(o.key)}
                className="h-4 w-4 accent-black"
              />
              <span className="flex-1">
                <span className="block text-[14px] font-semibold">
                  {o.courier} {o.service}
                </span>
                <span className="block text-[12px] text-soft">
                  {o.description ? `${o.description} · ` : ""}Estimasi {o.etd}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
