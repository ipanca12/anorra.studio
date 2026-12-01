-- =====================================================================
-- migration-sold.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah fungsi admin_product_sales untuk kolom "Terjual" di menu Produk.
-- Aman dijalankan ulang.
-- =====================================================================

-- Jumlah terjual per produk & ukuran (hanya admin).
-- "Terjual" = pesanan berstatus paid / shipped / completed.
create or replace function public.admin_product_sales()
returns table (product_id uuid, size text, units bigint)
language sql
security definer
set search_path = public
as $$
  select oi.product_id, oi.size, sum(oi.quantity)::bigint
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where auth.uid() is not null
     and oi.product_id is not null
     and o.payment_status in ('paid', 'shipped', 'completed')
   group by oi.product_id, oi.size;
$$;

revoke execute on function public.admin_product_sales() from public, anon;
grant  execute on function public.admin_product_sales() to authenticated;
