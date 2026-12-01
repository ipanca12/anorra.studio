-- =====================================================================
-- migration-dashboard.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah fungsi admin_sales_summary untuk halaman Dashboard penjualan.
-- Aman dijalankan ulang.
-- =====================================================================

-- Ringkasan penjualan untuk dashboard admin (per bulan, zona waktu Asia/Jakarta).
-- Yang dihitung "penjualan": pesanan berstatus paid / shipped / completed.
-- Nilai penjualan = jumlah harga produk (tanpa ongkir & kode unik).
create or replace function public.admin_sales_summary(p_months int default 12)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_months int := least(greatest(coalesce(p_months, 12), 1), 36);
  v_this   timestamp := date_trunc('month', now() at time zone 'Asia/Jakarta');
  v_start  timestamp;
  v_result json;
begin
  if auth.uid() is null then
    raise exception 'Hanya admin yang boleh melihat dashboard';
  end if;

  v_start := v_this - make_interval(months => v_months - 1);

  with valid as (
    select o.id,
           date_trunc('month', o.created_at at time zone 'Asia/Jakarta') as m
      from public.orders o
     where o.payment_status in ('paid', 'shipped', 'completed')
       and (o.created_at at time zone 'Asia/Jakarta') >= v_start
  ),
  lines as (
    select v.m, v.id as order_id, oi.product_name, oi.quantity,
           oi.price_at_purchase::bigint * oi.quantity as line_total
      from valid v
      join public.order_items oi on oi.order_id = v.id
  ),
  months as (
    select generate_series(v_start, v_this, interval '1 month') as m
  ),
  by_month as (
    select mo.m,
           (select count(*) from valid v where v.m = mo.m) as orders,
           coalesce((select sum(l.line_total) from lines l where l.m = mo.m), 0) as revenue,
           coalesce((select sum(l.quantity) from lines l where l.m = mo.m), 0) as units
      from months mo
  )
  select json_build_object(
    'months', (
      select json_agg(json_build_object(
               'month', to_char(m, 'YYYY-MM'),
               'orders', orders, 'revenue', revenue, 'units', units) order by m)
        from by_month),
    'top_products', (
      select coalesce(json_agg(t), '[]'::json)
        from (select product_name, sum(quantity)::int as units, sum(line_total)::bigint as revenue
                from lines group by product_name
               order by sum(quantity) desc, sum(line_total) desc limit 5) t),
    'pending', json_build_object(
      'waiting_payment',      (select count(*) from public.orders where payment_status = 'waiting_payment'),
      'waiting_verification', (select count(*) from public.orders where payment_status = 'waiting_verification'),
      'paid',                 (select count(*) from public.orders where payment_status = 'paid'),
      'shipped',              (select count(*) from public.orders where payment_status = 'shipped'))
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.admin_sales_summary(int) from public, anon;
grant  execute on function public.admin_sales_summary(int) to authenticated;
