import { CartProvider } from "@/context/CartContext";

export const metadata = {
  title: "Toko Virtual",
  manifest: "/game.webmanifest", // Android: "Pasang aplikasi" membuka layar penuh
  // iPhone: kalau ditambahkan ke Layar Utama, game terbuka layar penuh tanpa bilah Safari
  appleWebApp: { capable: true, title: "Anorra", statusBarStyle: "black-translucent" },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", maximumScale: 1, userScalable: false }; // layar tidak ikut zoom

// Keranjang yang sama dengan toko biasa (localStorage "cart:v1"), jadi isi keranjang ikut ke /keranjang & checkout
export default function GameLayout({ children }) {
  return <CartProvider>{children}</CartProvider>;
}
