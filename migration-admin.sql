-- =====================================================================
-- migration-admin.sql | Jalankan SEKALI di Supabase > SQL Editor
-- Menambah fungsi cancel_order untuk dashboard pesanan admin.
-- Aman dijalankan ulang.
-- =====================================================================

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
  if auth.uid() is null then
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
