export const ORDER_STATUS = {
  waiting_payment: { label: "Menunggu Pembayaran", cls: "bg-[#F8DEC7] text-[#8A4B14] dark:bg-[#3a2f10] dark:text-[#f5c451]" },
  waiting_verification: { label: "Menunggu Verifikasi", cls: "bg-[#D7E6F7] text-[#1F5E99] dark:bg-[#12293d] dark:text-[#7cc0ff]" },
  paid: { label: "Dibayar · Diproses", cls: "bg-[#D2E8D4] text-[#2F6B35] dark:bg-[#12301a] dark:text-[#6fcf7a]" },
  shipped: { label: "Dikirim", cls: "bg-[#E6D8F2] text-[#6A3C8C] dark:bg-[#2c1738] dark:text-[#d59cf0]" },
  completed: { label: "Selesai", cls: "bg-[#CFE5D0] text-[#2F6B35] dark:bg-[#12301a] dark:text-[#6fcf7a]" },
  cancelled: { label: "Dibatalkan", cls: "bg-[#F5D3D3] text-[#9A2F2F] dark:bg-[#3a1517] dark:text-[#ff8a8f]" },
};

export function statusInfo(status) {
  return ORDER_STATUS[status] || { label: status, cls: "bg-wash text-mute" };
}

// Pesanan yang boleh dihapus permanen dari admin. Yang sedang diproses (Dibayar / Dikirim)
// harus dibatalkan atau ditandai selesai dulu, supaya stok & riwayatnya tidak kacau.
export const DELETABLE_STATUSES = ["waiting_payment", "waiting_verification", "cancelled", "completed"];
