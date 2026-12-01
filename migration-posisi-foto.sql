-- =====================================================================
-- migration-posisi-foto.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah kolom image_settings (atur tampilan & posisi tiap foto produk).
-- Aman dijalankan ulang.
-- =====================================================================

-- Pengaturan tampilan tiap foto: { "<url foto>": { "fit": "cover"|"contain", "pos": "top"|"center"|"bottom" } }
-- Foto tanpa pengaturan tampil "penuh" dan di tengah (perilaku bawaan).
alter table public.products add column if not exists image_settings jsonb not null default '{}'::jsonb;
