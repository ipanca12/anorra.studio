import { Inter, Pirata_One, Roboto_Condensed } from "next/font/google";
import "./globals.css";
import { BRAND_NAME, BRAND_DESCRIPTION } from "@/lib/config";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const condensed = Roboto_Condensed({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-heading",
  display: "swap",
});

const blackletter = Pirata_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

export const metadata = {
  title: { default: BRAND_NAME, template: `%s | ${BRAND_NAME}` },
  description: BRAND_DESCRIPTION,
  // Safari iOS otomatis mengubah angka seperti nomor telepon menjadi link, yang memicu error hydration
  formatDetection: { telephone: false, email: false, address: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${inter.variable} ${condensed.variable} ${blackletter.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
