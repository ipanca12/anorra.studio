import { supabase } from "@/lib/supabase";

// Daftar produk aktif untuk katalog & beranda (termasuk jumlah terjual)
export async function getCatalogProducts() {
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, name, slug, price, compare_price, weight, image_url, images, image_settings, sizes_stock, category, tag, sold_offset, show_sold, created_at"
    )
    .eq("is_active", true)
    // Urutan diatur admin (Produk > Atur Urutan); produk dengan urutan sama: yang terbaru di depan
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Gagal memuat produk:", error.message);
    return { products: [], error: true };
  }

  const { data: counts } = await supabase.rpc("product_sold_counts");
  const soldMap = Object.fromEntries((counts || []).map((r) => [r.product_id, Number(r.units)]));
  const products = (data ?? []).map((p) => ({ ...p, sold_total: (soldMap[p.id] || 0) + (p.sold_offset || 0) }));
  return { products, error: false };
}
