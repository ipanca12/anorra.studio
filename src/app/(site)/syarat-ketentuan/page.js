import Link from "next/link";
import { CONTACT } from "@/lib/config";
import { waUrl } from "@/lib/whatsapp";

export const metadata = { title: "Terms & Conditions" };

const sections = [
  {
    title: "Pemesanan",
    body: "Pilih produk dan ukuran, masukkan ke keranjang, lalu lanjutkan ke checkout untuk mengisi data penerima, alamat, dan memilih kurir. Setelah pesanan dibuat, kamu mendapat nomor pesanan yang dipakai untuk memantau status di halaman Cek Pesanan.",
  },
  {
    title: "Pembayaran",
    body: "Pembayaran lewat transfer bank manual ke rekening yang tertera di halaman pesanan. Transfer sesuai nominal tepat, termasuk 3 digit kode unik di bagian akhir, lalu unggah foto bukti transfer. Pesanan diproses setelah pembayaran kami verifikasi.",
  },
  {
    title: "Pengiriman",
    body: "Ongkos kirim dihitung otomatis berdasarkan berat pesanan dan tujuan pengiriman, dengan pilihan kurir yang tersedia saat checkout. Nomor resi dan bukti pengiriman ditampilkan di halaman pesanan setelah paket dikirim.",
  },
  {
    title: "Stok dan Harga",
    body: "Stok setiap ukuran terbatas dan harga dapat berubah sewaktu-waktu. Stok dikurangi setelah pembayaran terverifikasi.",
  },
  {
    title: "Penukaran dan Pengembalian",
    body: "Untuk pertanyaan seputar penukaran ukuran atau pengembalian barang, hubungi Customer Service sebelum mengirim barang kembali.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 sm:py-24">
      <h1 className="text-center font-heading text-3xl font-bold uppercase sm:text-[40px]">Terms &amp; Conditions</h1>
      <div className="mx-auto mb-10 mt-5 h-0.5 w-16 bg-ink" />
      <div className="space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="mb-2 font-heading text-lg font-bold uppercase tracking-[0.02em]">{s.title}</h2>
            <p className="text-[15px] leading-7 text-[#333]">{s.body}</p>
          </section>
        ))}
      </div>
      <p className="mt-12 text-center text-[14px] text-mute">
        Ada pertanyaan?{" "}
        <a href={waUrl(CONTACT.whatsapp)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          Hubungi kami lewat WhatsApp
        </a>
        {" · "}
        <Link href="/cek-pesanan" className="underline underline-offset-4">
          Cek Pesanan
        </Link>
      </p>
    </div>
  );
}
