-- =====================================================================
-- seed-foto-model.sql | Jalankan SETELAH migration-foto-model.sql
-- Mengisi beranda dengan 5 foto model bawaan (file ada di folder public/lookbook).
-- Hanya berjalan jika tabel masih kosong. Foto bisa diganti/dihapus dari admin > Foto Model.
-- =====================================================================
insert into public.lookbook_photos (section, image_url, alt, sort_order)
select * from (values
  ('featured', '/lookbook/tangga-berdua.jpg',       'Dua model di tangga mengenakan kaos Anorra Studio hitam dan putih', 0),
  ('featured', '/lookbook/kaos-putih-model.jpg',    'Model mengenakan kaos putih Anorra dengan tulisan tangan',          1),
  ('lookbook', '/lookbook/anorra-pink.jpg',         'Model mengenakan kaos hitam Anorra dengan huruf pink',              0),
  ('lookbook', '/lookbook/lorong-hydrant.jpg',      'Model berdiri di lorong mengenakan kaos hitam Anorra ornamen',      1),
  ('lookbook', '/lookbook/kaos-hitam-ornamen.jpg',  'Model mengenakan kaos hitam Anorra dengan bingkai ornamen',         2)
) as v(section, image_url, alt, sort_order)
where not exists (select 1 from public.lookbook_photos);
