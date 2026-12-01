import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getCatalogProducts } from "@/lib/products";
import ProductBento from "@/components/ProductBento";
import PhotoSections from "@/components/PhotoSections";
import { BRAND_NAME, NEW_DROP_LABEL, SHOW_HOME_TITLE } from "@/lib/config";

export const revalidate = 60;

// Foto model (diatur dari admin > Foto Model). Gagal memuat tidak boleh merusak beranda.
async function getPhotos() {
  const { data, error } = await supabase
    .from("lookbook_photos")
    .select("id, section, image_url, alt, sort_order")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Gagal memuat foto model:", error.message);
    return [];
  }
  return data ?? [];
}

export default async function HomePage() {
  const [{ products, error }, photos] = await Promise.all([getCatalogProducts(), getPhotos()]);
  const featured = photos.filter((p) => p.section === "featured").slice(0, 2);
  const lookbook = photos.filter((p) => p.section === "lookbook").slice(0, 6);

  return (
    <>
      {SHOW_HOME_TITLE ? (
        <section className="mx-auto max-w-[1100px] px-4 pb-6 pt-4 sm:pt-8">
          <div className="relative mx-auto w-fit max-w-full">
            <h1 className="text-center font-display text-[clamp(2.75rem,12.5vw,8.75rem)] leading-[0.95] tracking-[-0.01em]">{BRAND_NAME}</h1>
            {NEW_DROP_LABEL ? (
              <span className="absolute -right-1 -top-1 rotate-[8deg] rounded-md bg-ink px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-white sm:-right-4 sm:-top-2 sm:px-3 sm:text-[12px]">
                {NEW_DROP_LABEL}
              </span>
            ) : null}
          </div>
        </section>
      ) : (
        <div className="h-5 sm:h-8" aria-hidden="true" />
      )}

      <ProductBento products={products.slice(0, 16)} error={error} />

      <div className="mt-10 flex justify-center px-4">
        <Link
          href="/koleksi"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-9 py-3.5 font-heading text-[15px] font-medium uppercase tracking-[0.03em] text-white transition-colors hover:bg-[#333]"
        >
          Discover all products
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M7 17L17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>

      <PhotoSections featured={featured} lookbook={lookbook} />
    </>
  );
}
