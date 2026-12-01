import Link from "next/link";
import Image from "next/image";
import { imageFitProps } from "@/lib/imageFit";
import { discountPercent, formatRupiah, formatSoldCount, isSoldOut } from "@/lib/format";

export default function ProductCard({ product, index = 0 }) {
  const soldOut = isSoldOut(product.sizes_stock);
  const discount = discountPercent(product.price, product.compare_price);
  const href = `/produk/${product.slug}`;
  const fit = imageFitProps(product.image_settings?.[product.image_url]);

  return (
    <article
      className="group relative"
      style={{ animation: `fadeUp 0.5s ease ${Math.min(index, 8) * 0.06}s forwards`, opacity: 0 }}
    >
      {discount > 0 && !soldOut && (
        <span className="absolute left-0 top-0 z-10 flex h-16 w-[84px] flex-col items-center justify-center rounded-full border border-sale bg-white text-[11px] font-medium leading-tight tracking-[0.1em] text-sale">
          <span>Save</span>
          <span>{discount}%OFF</span>
        </span>
      )}

      {soldOut ? (
        <span className="absolute right-0 top-0 z-10 bg-ink px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
          Sold Out
        </span>
      ) : product.tag ? (
        <span className="absolute right-0 top-0 z-10 bg-ink px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
          {product.tag}
        </span>
      ) : null}

      <Link href={href} className="block" aria-label={product.name}>
        <div className="relative aspect-[4/5] overflow-hidden bg-white">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(min-width: 1024px) 33vw, 50vw"
              style={fit.style}
              className={`${fit.className} transition-transform duration-500 group-hover:scale-[1.03] ${soldOut ? "opacity-50" : ""}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-wash text-xs tracking-wide text-[#bbb]">
              Foto belum tersedia
            </div>
          )}
        </div>
      </Link>

      <h3 className="mt-5 text-center font-heading text-[17px] font-medium leading-snug">
        <Link href={href} className="hover:underline underline-offset-4">
          {product.name}
        </Link>
      </h3>
      <div className="mt-1 text-center tabular-nums">
        {discount > 0 && (
          <p className="text-[13px] text-sale">
            <s>{formatRupiah(product.compare_price)}</s>
          </p>
        )}
        <p className="text-[15px] tracking-wide">{formatRupiah(product.price)}</p>
      </div>
      {product.show_sold && product.sold_total > 0 && (
        <p className="mt-1 text-center text-[12px] text-soft">{formatSoldCount(product.sold_total)} terjual</p>
      )}
    </article>
  );
}
