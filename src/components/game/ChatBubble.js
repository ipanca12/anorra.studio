"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ABOUT_TEXT, BANK, CONTACT } from "@/lib/config";
import { SIZES } from "@/lib/config";
import { discountPercent, formatRupiah } from "@/lib/format";

// Potret = frame diam pertama dari lembar karakter (kepala & dada), nama sesuai tokoh
const WHO = {
  pelayan: { name: "Luthfidoel", src: "/game/chars/pelayan-sheet.png", fw: 132, fh: 244, sw: 1452 },
  kasir: { name: "Alwi", src: "/game/chars/kasir-sheet.png", fw: 140, fh: 245, sw: 1540 },
  npc1: { name: "Taufan", src: "/game/chars/npc1-sheet.png", fw: 147, fh: 243, sw: 1764 },
  npc2: { name: "Annisa", src: "/game/chars/npc2-sheet.png", fw: 122, fh: 245, sw: 1464 },
  npc3: { name: "Ojan", src: "/game/chars/npc3-sheet.png?v=24", fw: 121, fh: 244, sw: 1452 },
  akial: { name: "Akial", src: "/game/chars/akial-sheet.png", fw: 128, fh: 244, sw: 1536 },
};
// Obrolan pelanggan (NPC): sapaan + obrolan santai + rekomendasi dari stok toko
const NPC_TALK = {
  npc1: {
    greet: "Hai cees! Lagi nyari-nyari baju nih buat manggung sama band aing nanti. Biar makin kece.",
    purpose: "Buat manggung sama band aing, cees! Harus tahan loncat-loncat.",
    style: "Gelap-gelap garang, yang penting kece di panggung.",
    budget: "Santai, asal kualitasnya mantep. Jangan yang murahan lah.",
    askmore: "Ada lagi yang mau ditanyain, cees?",
    askreco: "Hmm, menurut aing sih ada beberapa yang kece di sini, cees:",
    react: [
      "{n}, cees! Ini wajib. Bahannya enak dipakai loncat-loncat di panggung. Harganya {p}, murah buat segini kecenya.",
      "Kalau aing sih milih {n}. Gelap-gelap garang, pas buat manggung. {p} aja!",
      "{n} juga mantep, cees! Pasti makin kece kalau dipakai bareng band. {p}.",
    ],
  },
  npc2: {
    greet: "Hai! Aku lagi nyari baju yang cocok buat pacarku nih. Ada rekomendasi yang keren nggak?",
    purpose: "Buat kado pacarku, bentar lagi dia ulang tahun.",
    style: "Dia suka yang simpel dan warna gelap, tapi jangan yang ngebosenin.",
    budget: "Nggak terlalu mahal ya, yang penting dia suka.",
    askmore: "Ada lagi yang mau kamu tanyain?",
    askreco: "Menurutku ada beberapa yang bagus nih:",
    react: [
      "Aku sih suka {n}. Simpel tapi nggak ngebosenin, cocok buat kado. Harganya {p}.",
      "{n} juga bagus lho, kelihatan adem bahannya. Cuma {p}. Kamu pasti suka!",
      "Kalau mau tambah satu lagi, {n}. Pacarku pasti seneng. {p}.",
    ],
  },
  npc3: {
    greet: "uyy aya naon eyy",
    purpose: "Keur dipaké ngumpul jeung babaturan, nya.",
    style: "Nu santai, oversize weh nya, ulah ketat.",
    budget: "Nu ramah di kantong lah, ulah mahal teuing.",
    askmore: "Aya deui nu rék ditaroskeun?",
    askreco: "Cék kuring mah aya sababaraha nu sae:",
    react: [
      "Cék kuring mah {n} nu paling sae! Oversize pisan, nyaman. {p} we.",
      "{n} ogé lucu, meni santai. Hargana {p}. Cobaan tingali!",
      "Sok atuh {n}! Cocok pisan jeung babaturan. {p}.",
    ],
  },
  akial: {
    greet: "Assalamualaikum! Lagi nyar-nyari baju di ANORRA ya?",
    purpose: "Buat dipakai sehari-hari, ke kampus dan jalan-jalan.",
    style: "Yang sopan, longgar, dan adem dipakai seharian.",
    budget: "Yang sesuai kantong pelajar aja, insya Allah cukup.",
    askmore: "Masya Allah, ada lagi yang mau ditanyakan?",
    askreco: "Menurutku ada beberapa yang bagus, masya Allah:",
    react: [
      "Menurutku {n} bagus, masya Allah. Longgar dan adem dipakai seharian. Harganya {p}.",
      "{n} juga sopan dan nyaman, insya Allah awet. {p}. Coba dilihat ya.",
      "Aku suka {n}! Cocok buat sehari-hari. {p}, pas di kantong.",
    ],
  },
};
const PS = 0.72; // skala potret
const PW = 92; // lebar/tinggi jendela potret (px)

// Kotak dialog gaya RPG untuk pelayan / kasir. Jawaban dibuat dari data produk & konfigurasi toko.
export default function ChatBubble({ who, products, onClose, onProduct, onCheckout, onOrders }) {
  const router = useRouter();
  const [node, setNode] = useState("root");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const tree = useMemo(() => {
    const inStock = products.filter((p) => Object.values(p.sizes_stock || {}).some((n) => Number(n) > 0));
    const stockLine = (p) => {
      const sizes = SIZES.filter((s) => Number(p.sizes_stock?.[s] || 0) > 0).map((s) => `${s}:${p.sizes_stock[s]}`);
      return `• ${p.name} — ${sizes.length ? sizes.join(" ") : "habis"}`;
    };
    const back = { label: "Tanya yang lain", to: "root" };
    const bye = { label: "Sudah cukup, terima kasih", close: true };

    if (who === "pelayan") {
      const promos = products.filter((p) => discountPercent(p.price, p.compare_price) > 0);
      return {
        root: {
          text: "Selamat datang di ANORRA! Ada koleksi streetwear terbaru hari ini. Mau lihat-lihat?",
          options: [
            { label: "Ceritakan tentang Anorra", to: "about" },
            { label: "Rekomendasi produk", to: "reco" },
            { label: "Ada potongan harga?", to: "promo" },
            { label: "Cara memilih ukuran", to: "size" },
            bye,
          ],
        },
        about: { text: ABOUT_TEXT.join(" "), options: [back, bye] },
        reco: {
          text: inStock.length ? "Boleh coba lihat ini, stoknya masih ada:" : "Maaf, semua produk sedang habis. Cek lagi nanti ya!",
          options: [...inStock.slice(0, 3).map((p) => ({ label: `Lihat ${p.name}`, product: p })), back],
        },
        promo: {
          text: promos.length
            ? "Sedang ada harga spesial:\n" + promos.slice(0, 5).map((p) => `• ${p.name} (-${discountPercent(p.price, p.compare_price)}%)`).join("\n")
            : "Saat ini belum ada produk dengan potongan harga.",
          options: [...promos.slice(0, 2).map((p) => ({ label: `Lihat ${p.name}`, product: p })), back],
        },
        size: {
          text: `Ukuran yang tersedia: ${SIZES.join(", ")}. Stok tiap ukuran terlihat saat kamu memilih produk. Kalau masih ragu, tanya kami lewat WhatsApp ${CONTACT.whatsapp}.`,
          options: [back, bye],
        },
      };
    }

    if (NPC_TALK[who]) {
      // Pemain bertanya ke NPC; NPC menjawab sesuai wataknya dan NPC-lah yang merekomendasikan baju
      const t = NPC_TALK[who];
      const offers = inStock.slice(0, 4);
      const questions = [
        { label: "Lagi nyari baju buat apa?", to: "purpose" },
        { label: "Sukanya gaya apa nih?", to: "style" },
        { label: "Budgetnya kira-kira berapa?", to: "budget" },
      ];
      const followUp = [{ label: "Menurutmu baju apa yang bagus?", to: "reco" }, { label: "Tanya yang lain", to: "menu" }, bye];
      const tree = {
        root: { text: t.greet, options: [...questions, { label: "Sampai jumpa", close: true }] },
        menu: { text: t.askmore, options: [...questions, { label: "Menurutmu baju apa yang bagus?", to: "reco" }, bye] },
        purpose: { text: t.purpose, options: followUp },
        style: { text: t.style, options: followUp },
        budget: { text: t.budget, options: followUp },
        reco: {
          text: offers.length ? t.askreco : "Kayaknya semua lagi habis, cek lagi nanti ya!",
          options: [...offers.map((p, i) => ({ label: `${p.name} gimana?`, to: `r${i}` })), { label: "Tanya yang lain", to: "menu" }],
        },
      };
      offers.forEach((p, i) => {
        const off = discountPercent(p.price, p.compare_price);
        tree[`r${i}`] = {
          text: t.react[i % t.react.length].replace("{n}", p.name).replace("{p}", formatRupiah(p.price)) + (off > 0 ? ` Eh, lagi diskon ${off}% juga!` : ""),
          options: [{ label: `Lihat ${p.name}`, product: p }, { label: "Menurutmu yang lain?", to: "reco" }, bye],
        };
      });
      return tree;
    }

    // kasir
    return {
      root: {
        text: "Selamat datang di kasir! Mau tanya apa?",
        options: [
          { label: "Cara membeli", to: "how" },
          { label: "Cek stok produk", to: "stock" },
          { label: "Cara pembayaran", to: "pay" },
          { label: "Pengiriman & ongkir", to: "ship" },
          { label: "Cek status pesanan", to: "track" },
          { label: "Checkout sekarang", checkout: true },
          bye,
        ],
      },
      how: {
        text: "1) Dekati rak, tekan E, pilih ukuran, lalu \"Tambah ke keranjang\".\n2) Klik \"Checkout\" di atas layar.\n3) Isi nama, WhatsApp, alamat, dan pilih kurir.\n4) Transfer sesuai total, lalu unggah bukti transfer.",
        options: [{ label: "Checkout sekarang", checkout: true }, back, bye],
      },
      stock: {
        text: products.length ? "Stok saat ini (ukuran:jumlah):\n" + products.map(stockLine).join("\n") : "Belum ada produk.",
        options: [back, bye],
      },
      pay: {
        text: `Pembayaran lewat transfer ${BANK.name} ${BANK.account} a.n. ${BANK.holder}. Total sudah termasuk kode unik 3 digit, jadi transfer sesuai nominal persis di halaman pesanan. Setelah itu unggah bukti, admin akan memverifikasi.`,
        options: [back, bye],
      },
      ship: {
        text: "Kami kirim dari Bandung dengan JNE, J&T, atau SiCepat. Ongkos kirim dihitung otomatis di halaman checkout setelah kamu memilih alamat tujuan.",
        options: [back, bye],
      },
      track: {
        text: "Sudah pesan? Biar aku bantu cek di sini ya. Siapkan nomor pesanan atau nomor WhatsApp yang kamu pakai saat checkout.",
        options: [{ label: "Cek pesananku sekarang", orders: true }, back, bye],
      },
    };
  }, [who, products]);

  const cur = tree[node] || tree.root;

  function choose(o) {
    if (o.close) return onClose();
    if (o.product) return onProduct(o.product);
    if (o.checkout) return onCheckout();
    if (o.orders) return onOrders();
    if (o.href) return router.push(o.href);
    setNode(o.to);
  }

  const p = WHO[who];
  const gold = "border-[3px] border-[#f6c63c]";
  return (
    <div className="pointer-events-auto flex items-start font-mono text-white">
      <div className="relative z-10 shrink-0 pb-3">
        <div className={`${gold} overflow-hidden rounded-xl bg-[#9a6b1f]`} style={{ width: PW, height: PW }}>
          <div
            role="img"
            aria-label={p.name}
            style={{
              width: p.fw * PS,
              height: p.fh * PS,
              marginLeft: (PW - p.fw * PS) / 2,
              backgroundImage: `url(${p.src})`,
              backgroundSize: `${p.sw * PS}px ${p.fh * PS}px`,
              backgroundRepeat: "no-repeat",
              imageRendering: "pixelated",
            }}
          />
        </div>
        <span className={`${gold} absolute -bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#5d3d12] px-3 py-0.5 text-[13px] font-bold`}>{p.name}</span>
      </div>

      <div className={`${gold} relative -ml-2 min-w-0 flex-1 rounded-xl bg-[#9a6b1f] py-2.5 pl-5 pr-3 shadow-2xl [@media(max-height:520px)]:py-1.5`}>
        <button type="button" onClick={onClose} aria-label="Tutup obrolan" className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full text-sm text-white/80 hover:bg-black/20">✕</button>
        <p className="max-h-[26dvh] overflow-y-auto whitespace-pre-line pr-5 text-[14px] font-semibold leading-snug [text-shadow:1px_1px_0_#3b2508] [@media(max-height:520px)]:text-[12px]">{cur.text}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {cur.options.map((o) => (
            <button
              key={o.label}
              type="button"
              onClick={() => choose(o)}
              className={`rounded-full border-2 px-3 py-1 text-[12px] font-bold active:scale-95 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-0.5 [@media(max-height:520px)]:text-[11px] ${o.close ? "border-[#c9a24a] bg-transparent text-white/80" : "border-[#f6c63c] bg-[#5d3d12] text-white"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
