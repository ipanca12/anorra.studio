-- =====================================================================
-- migration-galeri.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah kolom images (beberapa foto per produk).
-- Aman dijalankan ulang.
-- =====================================================================

-- Galeri foto produk: semua foto (urutan tampil) disimpan di kolom images.
-- image_url tetap dipakai sebagai foto utama (katalog, keranjang, dll) = images[1].
alter table public.products add column if not exists images text[] not null default '{}';
alter table public.products drop constraint if exists products_images_check;
alter table public.products add constraint products_images_check check (cardinality(images) <= 10);

-- Produk lama yang sudah punya 1 foto: jadikan isi galeri
update public.products set images = array[image_url]
 where image_url is not null and cardinality(images) = 0;
