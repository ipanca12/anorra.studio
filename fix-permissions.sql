-- =====================================================================
-- fix-permissions.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Memperbaiki error "permission denied for table products".
-- Tabel baru di Supabase tidak otomatis boleh diakses lewat API; hak aksesnya
-- harus diberikan (GRANT). Aturan RLS tetap berlaku di atasnya.
-- Aman dijalankan ulang.
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- Pengunjung: hanya boleh BACA produk (RLS membatasi ke produk aktif)
grant select on public.products to anon;

-- Admin (user yang login): akses penuh (RLS: policy *_admin_all)
grant select, insert, update, delete on public.products    to authenticated;
grant select, insert, update, delete on public.orders      to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;
