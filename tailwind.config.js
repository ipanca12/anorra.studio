/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  darkMode: "class", // mode gelap hanya dipakai di panel admin (kelas "dark" dipasang di AdminShell)
  theme: {
    extend: {
      colors: {
        // Warna berikut berubah otomatis di mode gelap (nilainya di globals.css)
        ink: v("c-ink"),
        mute: v("c-mute"),
        soft: v("c-soft"),
        line: v("c-line"),
        wash: v("c-wash"),
        surface: v("c-surface"), // latar kartu/panel admin
        page: v("c-page"), // latar halaman admin
        subtle: v("c-subtle"), // latar baris/ringkasan admin
        inkfg: v("c-inkfg"), // teks di atas latar "ink"
        paper: "#FFFFFF",
        cream: "#FFFFFF", // latar halaman toko (tema hitam-putih)
        canvas: "#FAFAFA",
        sale: "#D9363E",
      },
      boxShadow: {
        card: "0 6px 18px rgb(0 0 0 / 0.10)",
      },
      fontFamily: {
        sans: ["var(--font-body)", "Arial", "sans-serif"],
        heading: ["var(--font-heading)", "Arial Narrow", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
