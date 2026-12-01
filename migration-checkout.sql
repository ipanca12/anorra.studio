-- =====================================================================
-- migration-checkout.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menyiapkan checkout: fungsi create_order, normalisasi WhatsApp, dan
-- mencabut izin INSERT langsung ke tabel pesanan (semua pesanan lewat create_order).
-- Aman dijalankan ulang.
-- =====================================================================

-- Normalisasi nomor WhatsApp ke bentuk 08xxxxxxxxxx (agar pencarian pesanan konsisten)
create or replace function public.normalize_whatsapp(p text)
returns text
language sql
immutable
as $$
  select case
    when d = ''      then ''
    when d like '62%' then '0' || substr(d, 3)
    when d like '8%'  then '0' || d
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) s;
$$;

-- Cari nomor invoice berdasarkan nomor WhatsApp
create or replace function public.find_orders_by_whatsapp(p_whatsapp text)
returns table (order_number text, payment_status text, total_amount int4, created_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select o.order_number, o.payment_status, o.total_amount, o.created_at
  from public.orders o
  where o.customer_whatsapp = public.normalize_whatsapp(p_whatsapp)
  order by o.created_at desc
  limit 20;
$$;

-- Simpan URL bukti transfer & ubah status menjadi waiting_verification
-- (URL harus berasal dari bucket payment-proofs)
create or replace function public.submit_payment_proof(p_order_number text, p_url text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  affected int;
begin
  if p_url is null or p_url !~ '^https://[^/]+/storage/v1/object/public/payment-proofs/' then
    raise exception 'URL bukti transfer tidak valid.';
  end if;

  update public.orders
     set payment_proof_url = p_url,
         payment_status    = 'waiting_verification'
   where order_number = p_order_number
     and payment_status in ('waiting_payment','waiting_verification');
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

-- Buat pesanan secara aman: harga & nama produk diambil dari tabel products (bukan dari browser),
-- stok dicek, nomor invoice acak dibuat, dan kode unik 3 digit dipilih agar total transfer tidak kembar.
create or replace function public.create_order(
  p_customer_name     text,
  p_whatsapp          text,
  p_address           text,
  p_destination_label text,
  p_courier_service   text,
  p_shipping_cost     int,
  p_items             jsonb,
  p_prefix            text default 'ORD'
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wa       text := public.normalize_whatsapp(p_whatsapp);
  v_order_id uuid := gen_random_uuid();
  v_number   text;
  v_subtotal bigint := 0;
  v_total    bigint;
  v_code     int;
  v_tries    int := 0;
  v_stock    int;
  v_rows     jsonb := '[]'::jsonb;
  it         record;
  prod       record;
begin
  if char_length(trim(coalesce(p_customer_name, ''))) not between 2 and 100 then
    raise exception 'Nama lengkap harus 2-100 karakter.';
  end if;
  if v_wa !~ '^08[0-9]{8,12}$' then
    raise exception 'Nomor WhatsApp tidak valid.';
  end if;
  if char_length(trim(coalesce(p_address, ''))) not between 10 and 500 then
    raise exception 'Alamat lengkap harus 10-500 karakter.';
  end if;
  if char_length(trim(coalesce(p_destination_label, ''))) not between 3 and 300 then
    raise exception 'Lokasi tujuan belum dipilih.';
  end if;
  if char_length(trim(coalesce(p_courier_service, ''))) not between 2 and 100 then
    raise exception 'Kurir belum dipilih.';
  end if;
  if p_shipping_cost is null or p_shipping_cost < 0 or p_shipping_cost > 1000000 then
    raise exception 'Ongkos kirim tidak valid.';
  end if;
  if coalesce(p_prefix, '') !~ '^[A-Z]{2,5}$' then
    raise exception 'Prefix pesanan tidak valid.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'Keranjang kosong atau terlalu banyak item.';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where coalesce(e->>'product_id', '') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
       or coalesce(e->>'size', '') !~ '^[A-Za-z0-9]{1,10}$'
       or (case when coalesce(e->>'quantity', '') ~ '^[0-9]{1,3}$' then (e->>'quantity')::int else 0 end) < 1
  ) then
    raise exception 'Data item keranjang tidak valid.';
  end if;

  for it in
    select (e->>'product_id')::uuid as pid, e->>'size' as size, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1, 2
  loop
    select id, name, price, is_active, sizes_stock into prod
      from public.products where id = it.pid;

    if not found or not prod.is_active then
      raise exception 'Salah satu produk sudah tidak tersedia. Buka keranjang untuk memperbarui.';
    end if;

    v_stock := coalesce((prod.sizes_stock ->> it.size)::int, 0);
    if v_stock < it.qty then
      raise exception 'Stok % ukuran % tidak cukup (tersisa %).', prod.name, it.size, v_stock;
    end if;

    v_subtotal := v_subtotal + prod.price::bigint * it.qty;
    v_rows := v_rows || jsonb_build_array(jsonb_build_object(
      'product_id', prod.id, 'product_name', prod.name, 'size', it.size,
      'quantity', it.qty, 'price', prod.price));
  end loop;

  -- Kode unik 3 digit; usahakan total belum dipakai pesanan lain yang menunggu pembayaran
  loop
    v_tries := v_tries + 1;
    v_code  := 100 + floor(random() * 900)::int;
    v_total := v_subtotal + p_shipping_cost + v_code;
    exit when v_tries >= 30 or not exists (
      select 1 from public.orders
       where total_amount = v_total
         and payment_status in ('waiting_payment', 'waiting_verification')
    );
  end loop;

  if v_total > 2000000000 then
    raise exception 'Total pesanan terlalu besar.';
  end if;

  -- Nomor invoice acak, mis. ANN-2611-3F9A2C7D (tidak berurutan agar tidak bisa ditebak)
  loop
    v_number := p_prefix || '-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMM') || '-'
                || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));
    exit when not exists (select 1 from public.orders where order_number = v_number);
  end loop;

  insert into public.orders (
    id, order_number, customer_name, customer_whatsapp, shipping_address,
    courier_service, shipping_cost, unique_code, total_amount
  ) values (
    v_order_id, v_number, trim(p_customer_name), v_wa,
    trim(p_address) || E'\n' || trim(p_destination_label),
    trim(p_courier_service), p_shipping_cost, v_code, v_total::int
  );

  insert into public.order_items (order_id, product_id, product_name, size, quantity, price_at_purchase)
  select v_order_id, (r->>'product_id')::uuid, r->>'product_name', r->>'size',
         (r->>'quantity')::int, (r->>'price')::int
  from jsonb_array_elements(v_rows) r;

  return json_build_object('order_number', v_number, 'total_amount', v_total, 'unique_code', v_code);
end;
$$;

grant execute on function public.normalize_whatsapp(text) to anon, authenticated;
grant execute on function public.find_orders_by_whatsapp(text) to anon, authenticated;
grant execute on function public.submit_payment_proof(text, text) to anon, authenticated;
grant execute on function public.create_order(text, text, text, text, text, int, jsonb, text) to anon, authenticated;

-- Pembeli tidak lagi boleh insert langsung; pesanan hanya lewat create_order()
drop policy if exists "orders_guest_insert" on public.orders;
drop policy if exists "order_items_guest_insert" on public.order_items;
