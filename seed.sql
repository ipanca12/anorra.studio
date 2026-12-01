-- =====================================================================
-- seed.sql | Data contoh agar katalog langsung terisi (tanpa foto).
-- Jalankan setelah schema.sql / migration.sql. Aman dijalankan ulang
-- (produk yang sudah ada diperbarui kategori, badge, dan harga coretnya).
-- =====================================================================
insert into public.products (name, slug, description, price, compare_price, weight, category, tag, sizes_stock) values
('Oversized Linen Shirt',  'oversized-linen-shirt',  'Kemeja linen potongan oversized. Bahan: 100% linen. Ringan dan adem.',     259000, 625000, 350, 'Atasan',    'NEW',  '{"S":5,"M":10,"L":10,"XL":5}'),
('Relaxed Wool Trousers',  'relaxed-wool-trousers',  'Celana wool potongan relaxed. Bahan: campuran wool.',                       249000, 600000, 500, 'Bawahan',   null,   '{"S":4,"M":8,"L":8,"XL":3}'),
('Structured Blazer',      'structured-blazer',      'Blazer dengan struktur tegas untuk tampilan rapi. Bahan: poliester blend.', 399000, 679000, 700, 'Outerwear', 'BEST', '{"S":3,"M":6,"L":6,"XL":2}'),
('Cotton Ribbed Tank',     'cotton-ribbed-tank',     'Tank top rib katun yang stretch dan nyaman.',                               189000, null,   200, 'Atasan',    null,   '{"S":10,"M":15,"L":12,"XL":6}'),
('Wide Leg Denim',         'wide-leg-denim',         'Jeans wide leg dengan denim tebal. Bahan: 100% katun denim.',               255000, 625000, 650, 'Bawahan',   'NEW',  '{"S":5,"M":9,"L":9,"XL":4}'),
('Minimal Tote Bag',       'minimal-tote-bag',       'Tote bag kanvas minimalis, muat laptop 14 inci.',                           349000, null,   400, 'Aksesoris', null,   '{"S":0,"M":12,"L":0,"XL":0}'),
('Cropped Knit Cardigan',  'cropped-knit-cardigan',  'Cardigan rajut model crop. Bahan: akrilik blend.',                          419000, null,   450, 'Outerwear', null,   '{"S":4,"M":7,"L":7,"XL":3}'),
('Silk Blend Scarf',       'silk-blend-scarf',       'Syal campuran sutra yang jatuh dan halus.',                                 259000, null,   120, 'Aksesoris', 'NEW',  '{"S":0,"M":8,"L":0,"XL":0}'),
('Tailored Midi Skirt',    'tailored-midi-skirt',    'Rok midi tailored dengan potongan A-line.',                                 379000, null,   400, 'Bawahan',   null,   '{"S":4,"M":8,"L":8,"XL":3}'),
('Boxy Crew Tee',          'boxy-crew-tee',          'Kaos boxy leher bulat. Bahan: katun combed 24s.',                           199000, null,   250, 'Atasan',    null,   '{"S":10,"M":20,"L":20,"XL":10}'),
('Wool Blend Coat',        'wool-blend-coat',        'Mantel panjang campuran wool untuk cuaca dingin.',                          899000, null,   1100,'Outerwear', 'BEST', '{"S":2,"M":4,"L":4,"XL":2}'),
('Leather Belt Classic',   'leather-belt-classic',   'Sabuk kulit klasik dengan gesper logam. (Contoh produk Sold Out)',          279000, null,   200, 'Aksesoris', null,   '{"S":0,"M":0,"L":0,"XL":0}')
on conflict (slug) do update
  set category = excluded.category,
      tag = excluded.tag,
      compare_price = excluded.compare_price;
