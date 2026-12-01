-- =====================================================================
-- migration-foto-model.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Membuat tabel lookbook_photos untuk foto model di beranda.
-- Aman dijalankan ulang.
-- =====================================================================

-- Foto model di beranda: section "featured" (2 foto besar) dan "lookbook" (galeri 3 kolom).
create table if not exists public.lookbook_photos (
  id          uuid primary key default gen_random_uuid(),
  section     text not null check (section in ('featured', 'lookbook')),
  image_url   text not null,
  alt         text,
  sort_order  int4 not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.lookbook_photos enable row level security;

drop policy if exists "lookbook_public_read" on public.lookbook_photos;
create policy "lookbook_public_read" on public.lookbook_photos
  for select to anon, authenticated using (true);

drop policy if exists "lookbook_admin_all" on public.lookbook_photos;
create policy "lookbook_admin_all" on public.lookbook_photos
  for all to authenticated using (true) with check (true);

grant select on public.lookbook_photos to anon;
grant select, insert, update, delete on public.lookbook_photos to authenticated;
