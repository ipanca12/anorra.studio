import Link from "next/link";
import Image from "next/image";
import { formatRupiah } from "@/lib/format";

export default function CartItemRow({ item, onQty, onRemove }) {
  const atMax = item.maxStock > 0 && item.qty >= item.maxStock;

  return (
    <li className="flex gap-4 border-b border-line py-6 sm:gap-6">
      <Link
        href={`/produk/${item.slug}`}
        className="relative block h-28 w-[88px] shrink-0 overflow-hidden bg-wash sm:h-32 sm:w-[102px]"
        aria-label={item.name}
      >
        {item.image_url ? (
          <Image src={item.image_url} alt={item.name} fill sizes="102px" className="object-cover" />
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/produk/${item.slug}`} className="font-heading text-base font-medium leading-snug hover:underline underline-offset-4">
              {item.name}
            </Link>
            <p className="mt-1 text-[13px] text-soft">Ukuran: {item.size}</p>
            <p className="mt-1 text-[13px] tabular-nums">{formatRupiah(item.price)}</p>
          </div>
          <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatRupiah(item.price * item.qty)}</p>
        </div>

        {item.unavailable ? (
          <p className="mt-2 text-[13px] text-sale">Stok ukuran ini habis atau produk tidak dijual lagi. Hapus item untuk lanjut.</p>
        ) : (
          atMax && <p className="mt-2 text-[12px] text-soft">Jumlah maksimal sesuai stok ({item.maxStock}).</p>
        )}

        <div className="mt-auto flex items-center justify-between pt-4">
          <div className="inline-flex items-center border border-line">
            <button
              type="button"
              aria-label={`Kurangi jumlah ${item.name}`}
              onClick={() => onQty(item.key, item.qty - 1)}
              disabled={item.unavailable || item.qty <= 1}
              className="h-10 w-10 text-lg disabled:text-[#ccc]"
            >
              −
            </button>
            <span className="w-10 text-center text-sm tabular-nums">{item.qty}</span>
            <button
              type="button"
              aria-label={`Tambah jumlah ${item.name}`}
              onClick={() => onQty(item.key, item.qty + 1)}
              disabled={item.unavailable || atMax}
              className="h-10 w-10 text-lg disabled:text-[#ccc]"
            >
              +
            </button>
          </div>

          <button type="button" onClick={() => onRemove(item.key)} className="text-[13px] text-mute underline underline-offset-4 hover:text-ink">
            Hapus
          </button>
        </div>
      </div>
    </li>
  );
}
