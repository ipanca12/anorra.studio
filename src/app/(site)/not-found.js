import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-32 text-center">
      <p className="mb-3 text-xs font-medium uppercase tracking-[0.25em] text-soft">404</p>
      <h1 className="font-heading text-3xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-3 text-mute">Produk atau halaman yang kamu cari tidak tersedia atau sudah tidak dijual.</p>
      <Link
        href="/#katalog"
        className="mt-8 inline-block bg-ink px-10 py-3.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#333]"
      >
        Lihat Koleksi
      </Link>
    </div>
  );
}
