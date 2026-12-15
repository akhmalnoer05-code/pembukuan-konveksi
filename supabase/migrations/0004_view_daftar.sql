-- View daftar untuk halaman aplikasi (mengikuti hak akses pemanggil).

create or replace view public.v_pengeluaran with (security_invoker = true) as
select
  e.id, e.tgl, e.nominal, e.catatan, e.foto_nota, e.created_at, e.created_by,
  e.kategori_id, k.nama as kategori,
  e.order_id, o.kode as order_kode,
  p.nama as dicatat_oleh
from public.expenses e
join public.kategori_pengeluaran k on k.id = e.kategori_id
join public.orders o on o.id = e.order_id
left join public.profiles p on p.id = e.created_by;

create or replace view public.v_pembayaran with (security_invoker = true) as
select
  py.id, py.tgl, py.nominal, py.jenis, py.metode, py.rekening, py.bukti, py.catatan, py.created_at,
  py.order_id, o.kode as order_kode, c.nama as customer_nama
from public.payments py
join public.orders o on o.id = py.order_id
left join public.customers c on c.id = o.customer_id;

create or replace view public.v_pembelian with (security_invoker = true) as
select
  pu.id, pu.tgl, pu.no_nota, pu.status_bayar, pu.foto_nota, pu.catatan, pu.created_at, pu.created_by,
  pu.supplier_id, s.nama as supplier_nama,
  coalesce(l.total, 0)::bigint as total,
  coalesce(l.jumlah_baris, 0)::int as jumlah_baris,
  l.ringkasan,
  pr.nama as dicatat_oleh
from public.purchases pu
left join public.suppliers s on s.id = pu.supplier_id
left join public.profiles pr on pr.id = pu.created_by
left join lateral (
  select sum(harga) as total, count(*) as jumlah_baris,
         string_agg(distinct bahan || coalesce(' ' || warna, ''), ', ') as ringkasan
  from public.material_lots where purchase_id = pu.id
) l on true;

create or replace view public.v_pemakaian with (security_invoker = true) as
select
  u.id, u.tgl, u.jumlah, u.catatan, u.created_at, u.order_id, o.kode as order_kode,
  u.lot_id, l.bahan, l.warna, l.label, l.satuan,
  round(u.jumlah * l.harga / l.jumlah_awal)::bigint as nilai
from public.material_usages u
join public.material_lots l on l.id = u.lot_id
join public.orders o on o.id = u.order_id;

grant select on public.v_pengeluaran, public.v_pembayaran, public.v_pembelian, public.v_pemakaian to authenticated;

-- Harga terakhir per desain + bahan + ukuran, untuk mengisi otomatis harga di order baru.
create or replace view public.v_harga_terakhir with (security_invoker = true) as
select distinct on (lower(it.nama_barang), lower(coalesce(it.bahan, '')), s.ukuran)
  it.nama_barang, coalesce(it.bahan, '') as bahan, s.ukuran, s.harga_satuan
from public.order_item_sizes s
join public.order_items it on it.id = s.item_id
join public.orders o on o.id = it.order_id
where s.harga_satuan > 0
order by lower(it.nama_barang), lower(coalesce(it.bahan, '')), s.ukuran, o.tgl_order desc, o.created_at desc;

grant select on public.v_harga_terakhir to authenticated;

-- Rekap produksi: jumlah pcs per desain, warna, ukuran.
create or replace view public.v_produksi with (security_invoker = true) as
select o.id as order_id, o.kode, o.tgl_order, o.status, it.nama_barang, it.warna, it.bahan, s.ukuran, s.urutan, s.qty
from public.order_item_sizes s
join public.order_items it on it.id = s.item_id
join public.orders o on o.id = it.order_id
where s.qty > 0;

grant select on public.v_produksi to authenticated;
