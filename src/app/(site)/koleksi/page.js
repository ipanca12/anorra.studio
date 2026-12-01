import CatalogBrowser from "@/components/CatalogBrowser";
import { getCatalogProducts } from "@/lib/products";

export const revalidate = 60;
export const metadata = { title: "Shop" };

export default async function CollectionPage() {
  const { products, error } = await getCatalogProducts();
  return <CatalogBrowser products={products} error={error} />;
}
