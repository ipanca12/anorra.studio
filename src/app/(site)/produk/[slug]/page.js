import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { discountPercent, formatRupiah, formatSoldCount, isSoldOut } from "@/lib/format";
import ProductGallery from "@/components/ProductGallery";
import ProductPurchase from "@/components/ProductPurchase";

export const revalidate = 60;

const getProduct = cache(async (slug) => {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, slug, description, price, compare_price, weight, image_url, images, image_settings, sizes_stock, category, tag, sold_offset, show_sold")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) console.error("Gagal memuat produk:", error.message);
  if (!data) return data;
  const { data: counts } = await supabase.rpc("product_sold_counts", { p_product_id: data.id });
  const web = Number(counts?.[0]?.units || 0);
  return { ...data, sold_total: web + (data.sold_offset || 0) };
});

export async function generateMetadata({ params }) {
  const product = await getProduct(params.slug);
  if (!product) return { title: "Produk tidak ditemukan" };
  return {
    title: product.name,
    description: product.description?.slice(0, 150) || undefined,
  };
}

export default async function ProductDetailPage({ params }) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const soldOut = isSoldOut(product.sizes_stock);
  const discount = discountPercent(product.price, product.compare_price);
  const images = product.images?.length ? product.images : product.image_url ? [product.image_url] : [];
  const badgeText = soldOut ? "Sold Out" : product.tag;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
      <nav aria-label="Breadcrumb" className="mb-8 text-xs text-soft">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/#katalog" className="hover:text-ink">Shop</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Foto */}
        <ProductGallery
          images={images}
          settings={product.image_settings || {}}
          name={product.name}
          overlay={
            badgeText ? (
              <span className="absolute left-4 top-4 z-10 bg-ink px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                {badgeText}
              </span>
            ) : null
          }
        />

        {/* Info */}
        <div>
          {product.category && (
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-soft">{product.category}</p>
          )}
          <h1 className="font-heading text-3xl font-semibold leading-tight sm:text-4xl">{product.name}</h1>

          <div className="mb-8 mt-5">
            {discount > 0 && <p className="text-lg tabular-nums text-sale line-through">{formatRupiah(product.compare_price)}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-2xl font-semibold tabular-nums">{formatRupiah(product.price)}</p>
              {discount > 0 && (
                <span className="border border-sale px-2.5 py-1 text-[11px] font-medium tracking-[0.08em] text-sale">
                  Save {discount}%OFF
                </span>
              )}
            </div>
          </div>

          {product.show_sold && product.sold_total > 0 && (
            <p className="-mt-5 mb-8 text-[13px] text-soft">{formatSoldCount(product.sold_total)} terjual</p>
          )}

          <ProductPurchase
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              weight: product.weight,
              image_url: product.image_url,
              sizes_stock: product.sizes_stock,
            }}
          />

          <div className="mt-12 border-t border-line pt-8">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em]">Deskripsi &amp; Size Chart</h2>
            <p className="whitespace-pre-line text-[14px] leading-7 text-mute">
              {product.description || "Belum ada deskripsi."}
            </p>
            <p className="mt-6 text-[13px] text-soft">Berat: {product.weight} gram</p>
          </div>
        </div>
      </div>
    </div>
  );
}
