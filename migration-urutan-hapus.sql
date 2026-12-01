-- =====================================================================
-- migration-urutan-hapus.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah: urutan produk (sort_order + admin_reorder_products) dan
-- hapus riwayat pesanan (admin_delete_orders).
-- Aman dijalankan ulang.
-- =====================================================================

-- Urutan tampil produk di toko (diatur admin). Angka kecil tampil lebih dulu.
alter table public.products add column if not exists sort_order int4 not null default 0;
create index if not exists idx_products_sort on public.products (sort_order);

-- Simpan urutan sekaligus: produk pertama di daftar p_ids mendapat urutan 0, dst. (hanya admin)
create or replace function public.admin_reorder_products(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Hanya admin yang boleh mengatur urutan produk';
  end if;

  update public.products p
     set sort_order = t.ord::int - 1
    from unnest(p_ids) with ordinality as t(id, ord)
   where p.id = t.id;
end;
$$;

revoke execute on function public.admin_reorder_products(uuid[]) from public, anon;
grant  execute on function public.admin_reorder_products(uuid[]) to authenticated;

-- Hapus riwayat pesanan permanen (hanya admin). Rincian item ikut terhapus otomatis.
-- Hanya status: waiting_payment, waiting_verification, cancelled, completed.
-- Pesanan Dibayar/Dikirim dilewati (batalkan atau tandai selesai dulu).
-- Mengembalikan daftar id pesanan yang benar-benar terhapus.
create or replace function public.admin_delete_orders(p_ids uuid[])
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
begin
  if auth.uid() is null then
    raise exception 'Hanya admin yang boleh menghapus pesanan';
  end if;

  with d as (
    delete from public.orders
     where id = any(p_ids)
       and payment_status in ('waiting_payment', 'waiting_verification', 'cancelled', 'completed')
    returning id
  )
  select coalesce(array_agg(id), '{}'::uuid[]) into v_ids from d;

  return v_ids;
end;
$$;

revoke execute on function public.admin_delete_orders(uuid[]) from public, anon;
grant  execute on function public.admin_delete_orders(uuid[]) to authenticated;
