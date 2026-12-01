// Semua teks & pengaturan brand ada di sini supaya mudah diganti.
export const BRAND_NAME = "ANORRA STUDIO"; // judul besar, footer, judul tab
export const BRAND_SHORT = "ANORRA"; // navbar & panel admin
export const BRAND_DESCRIPTION = "Fashion lokal berkualitas untuk gaya hidup modern.";

// Logo di navbar (file ada di folder public/). Ukuran asli file dipakai agar tidak gepeng.
// Untuk mengganti: timpa public/logo.png dengan logo baru (PNG transparan), lalu sesuaikan width/height.
// Kalau LOGO_IMAGE = null, navbar menampilkan tulisan BRAND_NAME.
export const LOGO_IMAGE = "/logo.png";
export const LOGO_SIZE = { width: 272, height: 120 };

// Logo bergerak (animasi): logo dipecah jadi 3 bentuk, tiap bentuk bergerak sendiri.
// `origin` = titik tumpu gerakan (persen dari lebar/tinggi logo). Kosongkan array ([]) untuk logo diam.
export const LOGO_LAYERS = [
  { src: "/logo-a.png", motion: "a", origin: "18% 96%" }, // huruf A
  { src: "/logo-b.png", motion: "b", origin: "58% 96%" }, // bentuk "n" + garis bawah
  { src: "/logo-c.png", motion: "c", origin: "82% 66%" }, // gumpalan kanan atas (melompat)
];

// Judul besar "ANORRA STUDIO" di beranda. false = disembunyikan (logo di navbar yang dipakai).
export const SHOW_HOME_TITLE = false;

// Label miring di pojok judul beranda. Kosongkan ("") untuk menyembunyikan.
export const NEW_DROP_LABEL = "NEW DROP";

export const SIZES = ["S", "M", "L", "XL"];

// Pilihan kategori di form produk admin & filter katalog
export const CATEGORIES = ["Atasan", "Bawahan", "Outerwear", "Aksesoris"];

// Awalan nomor pesanan, 2-5 huruf kapital (hasil: ANR-2611-3F9A2C7D)
export const ORDER_PREFIX = "ANR";

export const CATALOG_TITLE = "ALL PRODUCTS";

export const LOOKBOOK = {
  title: "LOOKBOOK",
  subtitle: "ANORRA ON THE STREET",
};

// Kontak. WhatsApp dipakai tombol chat melayang (format 08xx otomatis jadi 62xx);
// email & Instagram tampil di footer.
export const CONTACT = {
  whatsapp: "+62 857-9592-3708",
  instagram: "@anorra.studio",
  email: "anorrastudio@gmail.com",
};

// Rekening tujuan transfer (tampil di halaman pembayaran pembeli)
export const BANK = {
  name: "BCA",
  account: "2832543382",
  holder: "Muhamad Luthfi Zakaria",
};

// Link Instagram di footer (kosongkan untuk menyembunyikan).
export const SOCIALS = {
  instagram: "https://www.instagram.com/anorra.studio?jplx=MTNqaHc2MTZ6YmRwbA==",
};

// Teks halaman "About Us" (satu string = satu paragraf). Ganti dengan cerita brand kamu.
export const ABOUT_TEXT = [
  "ANORRA STUDIO menghadirkan pakaian dengan desain yang kuat untuk keseharian.",
  "Setiap koleksi dirancang dan diproduksi dengan perhatian pada detail, kualitas bahan, dan kenyamanan.",
];
