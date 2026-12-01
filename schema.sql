-- =====================================================================
-- schema.sql  |  Jalankan di Supabase > SQL Editor
-- =====================================================================
-- CATATAN KEAMANAN:
-- 1. Semua user yang LOGIN (role "authenticated") dianggap admin.
--    Matikan pendaftaran publik: Authentication > Providers > Email > nonaktifkan "Allow new users to sign up",
--    lalu buat akun admin manual lewat Authentication > Users.
-- 2. Pembeli (anon) TIDAK bisa membaca tabel orders secara langsung.
--    Mereka memakai fungsi RPC (get_order, find_orders_by_whatsapp, submit_payment_proof).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- TABEL
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  description  text,
  price        int4 not null check (price >= 0),
  compare_price int4,                                -- harga coret (opsional); badge diskon muncul jika > price
  weight       int4 not null default 300,           -- gram
  image_url    text,
  images       text[] not null default '{}' check (cardinality(images) <= 10), -- semua foto (urutan tampil); image_url = foto utama
  image_settings jsonb not null default '{}'::jsonb,                  -- tampilan tiap foto (fit/pos), kunci = URL foto
  category     text,                                 -- Atasan / Bawahan / Outerwear / Aksesoris
  tag          text check (tag in ('NEW','BEST')),   -- badge di kartu produk (opsional)
  sizes_stock  jsonb not null default '{"S":0,"M":0,"L":0,"XL":0}'::jsonb,
  is_active    boolean not null default true,
  sold_offset  int4 not null default 0 check (sold_offset >= 0),  -- penjualan nyata di luar website
  show_sold    boolean not null default true,                      -- tampilkan jumlah terjual ke pembeli
  sort_order   int4 not null default 0,                           -- urutan tampil di toko (diatur admin)
  created_at   timestamptz not null default now()
);

create table if not exists public.orders (
  id                 uuid primary key default gen_random_uuid(),
  order_number       text not null unique,
  customer_name      text not null,
  customer_whatsapp  text not null,
  shipping_address   text not null,
  courier_service    text,
  shipping_cost      int4 not null default 0,
  unique_code        int4 not null default 0,
  total_amount       int4 not null,
  payment_status     text not null default 'waiting_payment'
    check (payment_status in ('waiting_payment','waiting_verification','paid','shipped','completed','cancelled')),
  payment_proof_url  text,
  tracking_number    text,
  shipping_proof_url text,
  created_at         timestamptz not null default now()
);

create table if not exists public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders(id) on delete cascade,
  product_id         uuid references public.products(id) on delete set null,
  product_name       text not null,
  size               text not null,
  quantity           int4 not null check (quantity > 0),
  price_at_purchase  int4 not null check (price_at_purchase >= 0)
);

create index if not exists idx_orders_whatsapp on public.orders (customer_whatsapp);
create index if not exists idx_orders_status   on public.orders (payment_status);
create index if not exists idx_items_order     on public.order_items (order_id);

-- ---------------------------------------------------------------------
-- ADMIN = HANYA email admin (bukan sembarang user login)
-- GANTI email di bawah jika akun admin Anda berbeda.
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'admin@anorra.com', false);
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- products: publik hanya boleh baca produk aktif; admin bebas
create policy "products_public_read" on public.products
  for select to anon using (is_active = true);
create policy "products_admin_all" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- orders: pembeli TIDAK punya akses langsung; pesanan dibuat lewat fungsi create_order()
create policy "orders_admin_all" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- order_items: pembeli tidak punya akses langsung (diisi oleh create_order)
create policy "order_items_admin_all" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- HAK AKSES TABEL (GRANT) - wajib agar API bisa mengakses tabel
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- Pengunjung: hanya boleh BACA produk (RLS membatasi ke produk aktif)
grant select on public.products to anon;

-- Admin (user yang login): akses penuh (RLS: policy *_admin_all)
grant select, insert, update, delete on public.products    to authenticated;
grant select, insert, update, delete on public.orders      to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;

-- ---------------------------------------------------------------------
-- FUNGSI RPC UNTUK PEMBELI (security definer = melewati RLS secara terkontrol)
-- ---------------------------------------------------------------------

-- Detail satu pesanan berdasarkan nomor invoice (nomor invoice bersifat acak = "kunci" akses)
create or replace function public.get_order(p_order_number text)
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object(
    'order', to_jsonb(o),
    'items', coalesce(
      (select json_agg(to_jsonb(i) order by i.product_name) from public.order_items i where i.order_id = o.id),
      '[]'::json
    )
  )
  from public.orders o
  where o.order_number = p_order_number;
$$;

grant execute on function public.get_order(text) to anon, authenticated;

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


-- ---------------------------------------------------------------------
-- FUNGSI ADMIN: konfirmasi lunas + kurangi stok secara atomik
-- ---------------------------------------------------------------------
create or replace function public.confirm_payment(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  it record;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh mengonfirmasi pembayaran';
  end if;

  select payment_status into v_status from public.orders where id = p_order_id for update;
  if v_status is null then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if v_status not in ('waiting_payment','waiting_verification') then
    raise exception 'Pesanan berstatus % tidak bisa dikonfirmasi', v_status;
  end if;

  for it in select product_id, size, quantity from public.order_items where order_id = p_order_id loop
    update public.products
       set sizes_stock = jsonb_set(
             sizes_stock,
             array[it.size],
             to_jsonb(greatest(coalesce((sizes_stock ->> it.size)::int, 0) - it.quantity, 0))
           )
     where id = it.product_id;
  end loop;

  update public.orders set payment_status = 'paid' where id = p_order_id;
end;
$$;

revoke execute on function public.confirm_payment(uuid) from public, anon;
grant  execute on function public.confirm_payment(uuid) to authenticated;

-- Batalkan pesanan (hanya admin). Jika pesanan sudah lunas, stok dikembalikan.
create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  it record;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh membatalkan pesanan';
  end if;

  select payment_status into v_status from public.orders where id = p_order_id for update;
  if v_status is null then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if v_status in ('shipped', 'completed', 'cancelled') then
    raise exception 'Pesanan berstatus % tidak bisa dibatalkan', v_status;
  end if;

  -- stok sudah dikurangi saat pembayaran dikonfirmasi, jadi kembalikan
  if v_status = 'paid' then
    for it in
      select product_id, size, quantity from public.order_items
       where order_id = p_order_id and product_id is not null
    loop
      update public.products
         set sizes_stock = jsonb_set(
               sizes_stock,
               array[it.size],
               to_jsonb(coalesce((sizes_stock ->> it.size)::int, 0) + it.quantity)
             )
       where id = it.product_id;
    end loop;
  end if;

  update public.orders set payment_status = 'cancelled' where id = p_order_id;
end;
$$;

revoke execute on function public.cancel_order(uuid) from public, anon;
grant  execute on function public.cancel_order(uuid) to authenticated;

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
  if not public.is_admin() then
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
   where public.is_admin()
     and oi.product_id is not null
     and o.payment_status in ('paid', 'shipped', 'completed')
   group by oi.product_id, oi.size;
$$;

revoke execute on function public.admin_product_sales() from public, anon;
grant  execute on function public.admin_product_sales() to authenticated;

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

-- ---------------------------------------------------------------------
-- STORAGE BUCKETS (semua public-read lewat URL; batas 5 MB, hanya gambar)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('payment-proofs', 'payment-proofs', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('shipping-proofs','shipping-proofs',true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Pembeli boleh upload (INSERT) bukti transfer saja. Tidak ada policy SELECT untuk anon,
-- jadi isi bucket tidak bisa di-list; file hanya bisa dibuka lewat URL-nya.
create policy "payment_proofs_guest_upload" on storage.objects
  for insert to anon
  with check (bucket_id = 'payment-proofs');

-- Admin: akses penuh ke ketiga bucket
create policy "storage_admin_all" on storage.objects
  for all to authenticated
  using (public.is_admin() and bucket_id in ('product-images','payment-proofs','shipping-proofs'))
  with check (public.is_admin() and bucket_id in ('product-images','payment-proofs','shipping-proofs'));

-- ---------------------------------------------------------------------
-- FOTO MODEL DI BERANDA
-- ---------------------------------------------------------------------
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
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.lookbook_photos to anon;
grant select, insert, update, delete on public.lookbook_photos to authenticated;

-- ---------------------------------------------------------------------
-- URUTAN PRODUK & HAPUS RIWAYAT PESANAN (ADMIN)
-- ---------------------------------------------------------------------
-- Simpan urutan sekaligus: produk pertama di daftar p_ids mendapat urutan 0, dst. (hanya admin)
create or replace function public.admin_reorder_products(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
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
  if not public.is_admin() then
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
