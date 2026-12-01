-- =====================================================================
-- migration-terjual-toko.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah kolom sold_offset & show_sold, dan fungsi product_sold_counts
-- untuk menampilkan "N terjual" di katalog dan halaman produk.
-- Aman dijalankan ulang.
-- =====================================================================

-- Kolom untuk menampilkan "terjual" di toko
alter table public.products add column if not exists sold_offset int4 not null default 0;  -- penjualan nyata di luar website
alter table public.products add column if not exists show_sold boolean not null default true; -- tampilkan jumlah terjual ke pembeli
alter table public.products drop constraint if exists products_sold_offset_check;
alter table public.products add constraint products_sold_offset_check check (sold_offset >= 0);

-- Jumlah terjual lewat website per produk (hanya angka agregat, aman dibuka untuk publik).
-- "Terjual" = pesanan berstatus paid / shipped / completed.
create or replace function public.product_sold_counts(p_product_id uuid default null)
returns table (product_id uuid, units bigint)
language sql
stable
security definer
set search_path = public
as $$
  select oi.product_id, sum(oi.quantity)::bigint
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where oi.product_id is not null
     and o.payment_status in ('paid', 'shipped', 'completed')
     and (p_product_id is null or oi.product_id = p_product_id)
   group by oi.product_id;
$$;

grant execute on function public.product_sold_counts(uuid) to anon, authenticated;
