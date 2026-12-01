-- =====================================================================
-- migration.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Untuk database yang sudah menjalankan schema.sql versi sebelumnya.
-- Aman dijalankan ulang.
-- =====================================================================

-- 1. Kolom baru: kategori, badge, dan harga coret (untuk badge diskon)
alter table public.products add column if not exists category text;
alter table public.products add column if not exists tag text;
alter table public.products add column if not exists compare_price int4;

alter table public.products drop constraint if exists products_tag_check;
alter table public.products add constraint products_tag_check check (tag in ('NEW','BEST'));

-- 2. Status baru "completed" (Selesai) untuk panel admin
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('waiting_payment','waiting_verification','paid','shipped','completed','cancelled'));
