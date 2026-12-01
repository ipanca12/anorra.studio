-- =====================================================================
-- migration-notifikasi.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Mengaktifkan Realtime pada tabel orders agar angka notifikasi di menu
-- "Pesanan" langsung berubah saat ada pesanan masuk (tanpa menunggu 20 detik).
-- Opsional: tanpa ini angka tetap diperbarui otomatis tiap 20 detik.
-- Aman dijalankan ulang.
-- =====================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
