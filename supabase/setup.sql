-- ============================================================
-- Pembukuan Konveksi: SETUP DATABASE (gabungan semua migrasi)
-- Supabase > SQL Editor > New query > tempel SELURUH isi file ini > Run.
-- Cukup dijalankan SATU KALI pada project Supabase yang masih kosong.
-- ============================================================

-- ---------- 0001_skema.sql ----------
-- Pembukuan Konveksi: skema database
-- Jalankan sekali di Supabase: SQL Editor > New query > tempel seluruh isi file ini > Run.
-- Semua nominal Rupiah disimpan sebagai bilangan bulat (bigint), bukan teks.

create extension if not exists pgcrypto;

-- ============================================================
-- Pengguna & peran
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null default '',
  email text,
  peran text not null default 'staf' check (peran in ('pemilik', 'staf')),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_anggota() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and aktif);
$$;

create or replace function public.is_pemilik() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and aktif and peran = 'pemilik');
$$;

-- Pengguna pertama yang mendaftar otomatis menjadi pemilik; berikutnya staf.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, nama, peran)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'nama', ''), split_part(new.email, '@', 1)),
    case when exists (select 1 from public.profiles where peran = 'pemilik') then 'staf' else 'pemilik' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Pemilik terakhir tidak boleh diturunkan atau dinonaktifkan.
create or replace function public.jaga_pemilik_terakhir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.peran = 'pemilik' and old.aktif and (new.peran <> 'pemilik' or not new.aktif) then
    if not exists (select 1 from public.profiles where peran = 'pemilik' and aktif and id <> old.id) then
      raise exception 'Harus ada minimal satu pemilik aktif.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_jaga_pemilik before update on public.profiles
  for each row execute function public.jaga_pemilik_terakhir();

-- ============================================================
-- Pengaturan usaha (satu baris)
-- ============================================================
create table public.pengaturan (
  id int primary key default 1 check (id = 1),
  nama_usaha text not null default 'Nama Usaha',
  alamat text,
  no_wa text,
  email text,
  bank text,
  no_rekening text,
  atas_nama text,
  logo_path text,
  catatan_invoice text default 'Terima kasih atas pesanan Anda.',
  updated_at timestamptz not null default now()
);
insert into public.pengaturan (id) values (1);

-- ============================================================
-- Data master
-- ============================================================
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  kota text,
  no_wa text,
  alamat text,
  created_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  jenis text not null default 'kain' check (jenis in ('kain', 'rib', 'maklun', 'sablon', 'lainnya')),
  kontak text,
  catatan text,
  created_at timestamptz not null default now()
);

create table public.kategori_pengeluaran (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique,
  urutan int not null default 100,
  created_at timestamptz not null default now()
);
insert into public.kategori_pengeluaran (nama, urutan) values
  ('Bensin', 1), ('Ongkir barang', 2), ('Ongkir ke customer', 3),
  ('Transport online', 4), ('Makan', 5), ('Lain-lain', 99);

-- ============================================================
-- Order
-- ============================================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  customer_id uuid references public.customers(id) on delete restrict,
  tgl_order date not null default current_date,
  target_selesai date,
  status text not null default 'draft'
    check (status in ('draft', 'produksi', 'siap_kirim', 'dikirim', 'selesai', 'batal')),
  biaya_maklun_per_pcs bigint not null default 0 check (biaya_maklun_per_pcs >= 0),
  catatan text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  nama_barang text not null,
  warna text,
  lengan text not null default 'pendek' check (lengan in ('pendek', 'panjang', 'tanpa')),
  bahan text,
  urutan int not null default 0
);

create table public.order_item_sizes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.order_items(id) on delete cascade,
  ukuran text not null,
  qty int not null default 0 check (qty >= 0),
  harga_satuan bigint not null default 0 check (harga_satuan >= 0),
  urutan int not null default 0,
  unique (item_id, ukuran)
);

-- Biaya produksi opsional selain maklun: sablon, bordir, label, packing, dll.
create table public.order_costs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  nama_biaya text not null,
  cara_hitung text not null default 'total' check (cara_hitung in ('per_pcs', 'total')),
  nominal bigint not null check (nominal >= 0),
  created_at timestamptz not null default now()
);

-- ============================================================
-- Barang masuk & stok bahan
-- ============================================================
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  tgl date not null default current_date,
  supplier_id uuid references public.suppliers(id) on delete set null,
  no_nota text,
  status_bayar text not null default 'lunas' check (status_bayar in ('lunas', 'belum_lunas')),
  foto_nota text,
  catatan text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Satu baris = satu rol kain, atau satu lot rib/bahan lain.
-- jumlah_awal: kg untuk kain & rib, pcs untuk aksesoris. harga: total harga baris ini.
create table public.material_lots (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  jenis text not null default 'kain' check (jenis in ('kain', 'rib', 'lainnya')),
  bahan text not null,
  warna text,
  label text,
  satuan text not null default 'kg' check (satuan in ('kg', 'pcs', 'meter')),
  jumlah_awal numeric(12, 2) not null check (jumlah_awal > 0),
  harga bigint not null check (harga >= 0),
  created_at timestamptz not null default now()
);

create table public.material_usages (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.material_lots(id) on delete restrict,
  order_id uuid not null references public.orders(id) on delete cascade,
  tgl date not null default current_date,
  jumlah numeric(12, 2) not null check (jumlah > 0),
  catatan text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Pemakaian tidak boleh melebihi sisa stok.
create or replace function public.cek_sisa_stok() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_awal numeric;
  v_terpakai numeric;
begin
  select jumlah_awal into v_awal from public.material_lots where id = new.lot_id for update;
  select coalesce(sum(jumlah), 0) into v_terpakai
    from public.material_usages where lot_id = new.lot_id and id <> new.id;
  if v_terpakai + new.jumlah > v_awal then
    raise exception 'Pemakaian melebihi sisa stok (sisa %).', v_awal - v_terpakai;
  end if;
  return new;
end;
$$;

create trigger material_usages_cek_sisa before insert or update on public.material_usages
  for each row execute function public.cek_sisa_stok();

-- ============================================================
-- Pengeluaran operasional (wajib terkait order)
-- ============================================================
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  tgl date not null default current_date,
  kategori_id uuid not null references public.kategori_pengeluaran(id) on delete restrict,
  nominal bigint not null check (nominal > 0),
  order_id uuid not null references public.orders(id) on delete cascade,
  catatan text,
  foto_nota text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Pembayaran customer
-- ============================================================
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  tgl date not null default current_date,
  nominal bigint not null check (nominal > 0),
  jenis text not null default 'dp' check (jenis in ('dp', 'cicilan', 'pelunasan')),
  metode text not null default 'transfer' check (metode in ('transfer', 'tunai', 'qris')),
  rekening text,
  bukti text,
  catatan text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Invoice: dibuat otomatis untuk setiap order baru
-- ============================================================
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  nomor text not null unique,
  tgl_terbit date not null default current_date,
  token uuid not null unique default gen_random_uuid(),
  terakhir_dikirim timestamptz
);

create or replace function public.buat_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_prefix text := 'INV/' || to_char(new.tgl_order, 'YYYY/MM') || '/';
  v_urut int;
begin
  perform pg_advisory_xact_lock(hashtext(v_prefix));
  select coalesce(max(split_part(nomor, '/', 4)::int), 0) + 1 into v_urut
    from public.invoices where nomor like v_prefix || '%';
  insert into public.invoices (order_id, nomor, tgl_terbit)
  values (new.id, v_prefix || lpad(v_urut::text, 3, '0'), new.tgl_order);
  return new;
end;
$$;

create trigger orders_buat_invoice after insert on public.orders
  for each row execute function public.buat_invoice();

create or replace function public.sentuh_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end;
$$;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.sentuh_updated_at();
create trigger pengaturan_updated_at before update on public.pengaturan
  for each row execute function public.sentuh_updated_at();

-- ============================================================
-- Index
-- ============================================================
create index on public.orders (tgl_order desc);
create index on public.orders (customer_id);
create index on public.order_items (order_id);
create index on public.order_item_sizes (item_id);
create index on public.order_costs (order_id);
create index on public.material_lots (purchase_id);
create index on public.material_usages (lot_id);
create index on public.material_usages (order_id);
create index on public.expenses (order_id);
create index on public.expenses (tgl desc);
create index on public.payments (order_id);
create index on public.payments (tgl desc);
create index on public.purchases (tgl desc);

-- ============================================================
-- View ringkasan (mengikuti hak akses pemanggil)
-- ============================================================
create or replace view public.v_order_ringkas with (security_invoker = true) as
select
  o.id, o.kode, o.status, o.tgl_order, o.target_selesai, o.customer_id,
  c.nama as customer_nama, c.no_wa as customer_wa,
  coalesce(t.total_pcs, 0)::int as total_pcs,
  coalesce(t.tagihan, 0)::bigint as tagihan,
  coalesce(p.dibayar, 0)::bigint as dibayar,
  (coalesce(t.tagihan, 0) - coalesce(p.dibayar, 0))::bigint as sisa,
  i.nomor as invoice_nomor
from public.orders o
left join public.customers c on c.id = o.customer_id
left join public.invoices i on i.order_id = o.id
left join lateral (
  select sum(s.qty) as total_pcs, sum(s.qty * s.harga_satuan) as tagihan
  from public.order_items it join public.order_item_sizes s on s.item_id = it.id
  where it.order_id = o.id
) t on true
left join lateral (
  select sum(nominal) as dibayar from public.payments where order_id = o.id
) p on true;

create or replace view public.v_stok with (security_invoker = true) as
select
  l.id, l.purchase_id, l.jenis, l.bahan, l.warna, l.label, l.satuan,
  l.jumlah_awal, l.harga,
  coalesce(u.terpakai, 0) as terpakai,
  l.jumlah_awal - coalesce(u.terpakai, 0) as sisa,
  round(l.harga / l.jumlah_awal)::bigint as harga_per_satuan,
  round(l.harga * (l.jumlah_awal - coalesce(u.terpakai, 0)) / l.jumlah_awal)::bigint as nilai_sisa,
  pu.tgl as tgl_beli, s.nama as supplier_nama
from public.material_lots l
join public.purchases pu on pu.id = l.purchase_id
left join public.suppliers s on s.id = pu.supplier_id
left join lateral (
  select sum(jumlah) as terpakai from public.material_usages where lot_id = l.id
) u on true;

-- Laba per order: hanya untuk pemilik.
create or replace view public.v_order_laba with (security_invoker = true) as
select
  r.id, r.kode, r.status, r.tgl_order, r.customer_nama, r.total_pcs, r.tagihan, r.dibayar, r.sisa,
  coalesce(b.nilai, 0)::bigint as biaya_bahan,
  (o.biaya_maklun_per_pcs * r.total_pcs)::bigint as biaya_maklun,
  coalesce(k.nilai, 0)::bigint as biaya_lain,
  coalesce(e.nilai, 0)::bigint as pengeluaran,
  (coalesce(b.nilai, 0) + o.biaya_maklun_per_pcs * r.total_pcs + coalesce(k.nilai, 0))::bigint as hpp,
  (r.tagihan - coalesce(b.nilai, 0) - o.biaya_maklun_per_pcs * r.total_pcs
     - coalesce(k.nilai, 0) - coalesce(e.nilai, 0))::bigint as laba
from public.v_order_ringkas r
join public.orders o on o.id = r.id
left join lateral (
  select round(sum(u.jumlah * l.harga / l.jumlah_awal)) as nilai
  from public.material_usages u join public.material_lots l on l.id = u.lot_id
  where u.order_id = r.id
) b on true
left join lateral (
  select sum(case when c.cara_hitung = 'per_pcs' then c.nominal * r.total_pcs else c.nominal end) as nilai
  from public.order_costs c where c.order_id = r.id
) k on true
left join lateral (
  select sum(nominal) as nilai from public.expenses where order_id = r.id
) e on true
where public.is_pemilik();

-- ============================================================
-- Invoice publik (link yang dikirim ke customer lewat WhatsApp)
-- ============================================================
create or replace function public.invoice_publik(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invoice', jsonb_build_object('nomor', i.nomor, 'tgl_terbit', i.tgl_terbit),
    'order', jsonb_build_object('kode', r.kode, 'tgl_order', r.tgl_order, 'total_pcs', r.total_pcs,
                                'tagihan', r.tagihan, 'dibayar', r.dibayar, 'sisa', r.sisa),
    'customer', jsonb_build_object('nama', c.nama, 'kota', c.kota, 'alamat', c.alamat, 'no_wa', c.no_wa),
    'usaha', (select jsonb_build_object('nama_usaha', nama_usaha, 'alamat', alamat, 'no_wa', no_wa,
                     'email', email, 'bank', bank, 'no_rekening', no_rekening, 'atas_nama', atas_nama,
                     'logo_path', logo_path, 'catatan_invoice', catatan_invoice)
              from public.pengaturan where id = 1),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nama_barang', it.nama_barang, 'warna', it.warna, 'lengan', it.lengan, 'bahan', it.bahan,
        'ukuran', (select coalesce(jsonb_agg(jsonb_build_object('ukuran', s.ukuran, 'qty', s.qty,
                       'harga_satuan', s.harga_satuan) order by s.urutan), '[]'::jsonb)
                   from public.order_item_sizes s where s.item_id = it.id and s.qty > 0)
      ) order by it.urutan)
      from public.order_items it where it.order_id = o.id), '[]'::jsonb),
    'payments', coalesce((
      select jsonb_agg(jsonb_build_object('tgl', p.tgl, 'nominal', p.nominal, 'jenis', p.jenis,
                                          'metode', p.metode) order by p.tgl, p.created_at)
      from public.payments p where p.order_id = o.id), '[]'::jsonb)
  )
  from public.invoices i
  join public.orders o on o.id = i.order_id
  join (
    select o2.id, o2.kode, o2.tgl_order,
      coalesce(sum(s.qty), 0)::int as total_pcs,
      coalesce(sum(s.qty * s.harga_satuan), 0)::bigint as tagihan,
      (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id)::bigint as dibayar,
      (coalesce(sum(s.qty * s.harga_satuan), 0)
        - (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id))::bigint as sisa
    from public.orders o2
    left join public.order_items it on it.order_id = o2.id
    left join public.order_item_sizes s on s.item_id = it.id
    group by o2.id
  ) r on r.id = o.id
  left join public.customers c on c.id = o.customer_id
  where i.token = p_token and o.status <> 'batal';
$$;

-- ============================================================
-- Hak akses (Row Level Security)
--   Pemilik: semua.
--   Staf: melihat data, mencatat barang masuk, pemakaian bahan, dan pengeluaran.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.pengaturan enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.kategori_pengeluaran enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_sizes enable row level security;
alter table public.order_costs enable row level security;
alter table public.purchases enable row level security;
alter table public.material_lots enable row level security;
alter table public.material_usages enable row level security;
alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.invoices enable row level security;

create policy baca on public.profiles for select to authenticated using (public.is_anggota() or id = auth.uid());
create policy ubah on public.profiles for update to authenticated using (public.is_pemilik()) with check (public.is_pemilik());

create policy baca on public.pengaturan for select to authenticated using (public.is_anggota());
create policy ubah on public.pengaturan for update to authenticated using (public.is_pemilik()) with check (public.is_pemilik());

-- Tabel yang hanya diubah pemilik
do $$
declare t text;
begin
  foreach t in array array['customers', 'suppliers', 'kategori_pengeluaran', 'orders', 'order_items',
                           'order_item_sizes', 'order_costs', 'payments']
  loop
    execute format('create policy baca on public.%I for select to authenticated using (public.is_anggota())', t);
    execute format('create policy tambah on public.%I for insert to authenticated with check (public.is_pemilik())', t);
    execute format('create policy ubah on public.%I for update to authenticated using (public.is_pemilik()) with check (public.is_pemilik())', t);
    execute format('create policy hapus on public.%I for delete to authenticated using (public.is_pemilik())', t);
  end loop;
end $$;

-- Staf boleh menambah supplier baru saat mencatat barang masuk
create policy tambah_staf on public.suppliers for insert to authenticated with check (public.is_anggota());

-- Tabel yang boleh dicatat staf; staf hanya mengubah/menghapus catatannya sendiri
do $$
declare t text;
begin
  foreach t in array array['purchases', 'material_usages', 'expenses']
  loop
    execute format('create policy baca on public.%I for select to authenticated using (public.is_anggota())', t);
    execute format('create policy tambah on public.%I for insert to authenticated with check (public.is_anggota())', t);
    execute format('create policy ubah on public.%I for update to authenticated using (public.is_pemilik() or created_by = auth.uid()) with check (public.is_anggota())', t);
    execute format('create policy hapus on public.%I for delete to authenticated using (public.is_pemilik() or created_by = auth.uid())', t);
  end loop;
end $$;

create policy baca on public.material_lots for select to authenticated using (public.is_anggota());
create policy tambah on public.material_lots for insert to authenticated with check (
  public.is_anggota() and exists (
    select 1 from public.purchases p where p.id = purchase_id and (public.is_pemilik() or p.created_by = auth.uid())));
create policy ubah on public.material_lots for update to authenticated using (
  public.is_pemilik() or exists (select 1 from public.purchases p where p.id = purchase_id and p.created_by = auth.uid()))
  with check (public.is_anggota());
create policy hapus on public.material_lots for delete to authenticated using (
  public.is_pemilik() or exists (select 1 from public.purchases p where p.id = purchase_id and p.created_by = auth.uid()));

create policy baca on public.invoices for select to authenticated using (public.is_anggota());
create policy ubah on public.invoices for update to authenticated using (public.is_pemilik()) with check (public.is_pemilik());

grant execute on function public.invoice_publik(uuid) to anon, authenticated;
grant select on public.v_order_ringkas, public.v_stok, public.v_order_laba to authenticated;

-- ---------- 0002_storage.sql ----------
-- Penyimpanan foto nota, bukti transfer, dan logo usaha (bucket privat).
insert into storage.buckets (id, name, public)
values ('nota', 'nota', false)
on conflict (id) do nothing;

create policy "nota_baca" on storage.objects for select to authenticated
  using (bucket_id = 'nota' and public.is_anggota());
create policy "nota_unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'nota' and public.is_anggota());
create policy "nota_hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'nota' and (public.is_pemilik() or owner = auth.uid()));

-- Logo usaha ditampilkan di invoice publik, jadi bucket-nya publik (hanya pemilik yang bisa mengunggah).
insert into storage.buckets (id, name, public)
values ('logo', 'logo', true)
on conflict (id) do nothing;

create policy "logo_unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'logo' and public.is_pemilik());
create policy "logo_ubah" on storage.objects for update to authenticated
  using (bucket_id = 'logo' and public.is_pemilik());
create policy "logo_hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'logo' and public.is_pemilik());

-- ---------- 0003_fungsi_simpan.sql ----------
-- Fungsi simpan yang atomik (semua baris tersimpan atau tidak sama sekali).
-- security invoker: aturan hak akses (RLS) tetap berlaku untuk pemanggil.

-- Simpan order beserta item dan ukurannya. Item lama diganti seluruhnya.
-- payload: {id?, kode, customer_id?, customer_baru?: {nama, kota, no_wa}, tgl_order, target_selesai?,
--           status, biaya_maklun_per_pcs, catatan?, items: [{nama_barang, warna, lengan, bahan,
--           ukuran: [{ukuran, qty, harga_satuan}]}]}
create or replace function public.simpan_order(payload jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid := nullif(payload ->> 'id', '')::uuid;
  v_customer uuid := nullif(payload ->> 'customer_id', '')::uuid;
  v_item jsonb;
  v_item_id uuid;
  v_size jsonb;
  v_i int := 0;
  v_j int;
begin
  if coalesce(trim(payload ->> 'kode'), '') = '' then
    raise exception 'Kode order wajib diisi.';
  end if;
  if jsonb_array_length(coalesce(payload -> 'items', '[]'::jsonb)) = 0 then
    raise exception 'Order harus punya minimal satu item.';
  end if;

  if v_customer is null and coalesce(trim(payload -> 'customer_baru' ->> 'nama'), '') <> '' then
    insert into customers (nama, kota, no_wa)
    values (trim(payload -> 'customer_baru' ->> 'nama'),
            nullif(trim(payload -> 'customer_baru' ->> 'kota'), ''),
            nullif(trim(payload -> 'customer_baru' ->> 'no_wa'), ''))
    returning id into v_customer;
  end if;

  if v_id is null then
    insert into orders (kode, customer_id, tgl_order, target_selesai, status, biaya_maklun_per_pcs, catatan)
    values (trim(payload ->> 'kode'), v_customer,
            coalesce(nullif(payload ->> 'tgl_order', '')::date, current_date),
            nullif(payload ->> 'target_selesai', '')::date,
            coalesce(nullif(payload ->> 'status', ''), 'draft'),
            coalesce(nullif(payload ->> 'biaya_maklun_per_pcs', '')::bigint, 0),
            nullif(trim(payload ->> 'catatan'), ''))
    returning id into v_id;
  else
    update orders set
      kode = trim(payload ->> 'kode'),
      customer_id = v_customer,
      tgl_order = coalesce(nullif(payload ->> 'tgl_order', '')::date, tgl_order),
      target_selesai = nullif(payload ->> 'target_selesai', '')::date,
      status = coalesce(nullif(payload ->> 'status', ''), status),
      biaya_maklun_per_pcs = coalesce(nullif(payload ->> 'biaya_maklun_per_pcs', '')::bigint, 0),
      catatan = nullif(trim(payload ->> 'catatan'), '')
    where id = v_id;
    if not found then
      raise exception 'Order tidak ditemukan atau Anda tidak punya akses.';
    end if;
    delete from order_items where order_id = v_id;
  end if;

  for v_item in select * from jsonb_array_elements(payload -> 'items') loop
    v_i := v_i + 1;
    if coalesce(trim(v_item ->> 'nama_barang'), '') = '' then
      raise exception 'Nama barang pada item ke-% wajib diisi.', v_i;
    end if;
    insert into order_items (order_id, nama_barang, warna, lengan, bahan, urutan)
    values (v_id, trim(v_item ->> 'nama_barang'), nullif(trim(v_item ->> 'warna'), ''),
            coalesce(nullif(v_item ->> 'lengan', ''), 'pendek'), nullif(trim(v_item ->> 'bahan'), ''), v_i)
    returning id into v_item_id;

    v_j := 0;
    for v_size in select * from jsonb_array_elements(coalesce(v_item -> 'ukuran', '[]'::jsonb)) loop
      v_j := v_j + 1;
      if coalesce(trim(v_size ->> 'ukuran'), '') <> '' then
        insert into order_item_sizes (item_id, ukuran, qty, harga_satuan, urutan)
        values (v_item_id, upper(trim(v_size ->> 'ukuran')),
                coalesce(nullif(v_size ->> 'qty', '')::int, 0),
                coalesce(nullif(v_size ->> 'harga_satuan', '')::bigint, 0), v_j);
      end if;
    end loop;
  end loop;

  return v_id;
end;
$$;

-- Simpan nota barang masuk beserta baris bahannya (satu baris = satu rol / satu lot).
-- payload: {tgl, supplier_id?, supplier_baru?: {nama, jenis}, no_nota?, status_bayar, foto_nota?, catatan?,
--           baris: [{jenis, bahan, warna, label, satuan, jumlah_awal, harga}]}
create or replace function public.simpan_pembelian(payload jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid;
  v_supplier uuid := nullif(payload ->> 'supplier_id', '')::uuid;
  v_row jsonb;
  v_i int := 0;
begin
  if jsonb_array_length(coalesce(payload -> 'baris', '[]'::jsonb)) = 0 then
    raise exception 'Isi minimal satu baris bahan.';
  end if;

  if v_supplier is null and coalesce(trim(payload -> 'supplier_baru' ->> 'nama'), '') <> '' then
    insert into suppliers (nama, jenis)
    values (trim(payload -> 'supplier_baru' ->> 'nama'),
            coalesce(nullif(payload -> 'supplier_baru' ->> 'jenis', ''), 'kain'))
    returning id into v_supplier;
  end if;

  insert into purchases (tgl, supplier_id, no_nota, status_bayar, foto_nota, catatan)
  values (coalesce(nullif(payload ->> 'tgl', '')::date, current_date), v_supplier,
          nullif(trim(payload ->> 'no_nota'), ''),
          coalesce(nullif(payload ->> 'status_bayar', ''), 'lunas'),
          nullif(payload ->> 'foto_nota', ''), nullif(trim(payload ->> 'catatan'), ''))
  returning id into v_id;

  for v_row in select * from jsonb_array_elements(payload -> 'baris') loop
    v_i := v_i + 1;
    if coalesce(trim(v_row ->> 'bahan'), '') = '' then
      raise exception 'Nama bahan pada baris ke-% wajib diisi.', v_i;
    end if;
    if coalesce(nullif(v_row ->> 'jumlah_awal', '')::numeric, 0) <= 0 then
      raise exception 'Berat/jumlah pada baris ke-% harus lebih dari 0.', v_i;
    end if;
    insert into material_lots (purchase_id, jenis, bahan, warna, label, satuan, jumlah_awal, harga)
    values (v_id, coalesce(nullif(v_row ->> 'jenis', ''), 'kain'), trim(v_row ->> 'bahan'),
            nullif(trim(v_row ->> 'warna'), ''), nullif(trim(v_row ->> 'label'), ''),
            coalesce(nullif(v_row ->> 'satuan', ''), 'kg'),
            (v_row ->> 'jumlah_awal')::numeric,
            coalesce(nullif(v_row ->> 'harga', '')::bigint, 0));
  end loop;

  return v_id;
end;
$$;

grant execute on function public.simpan_order(jsonb) to authenticated;
grant execute on function public.simpan_pembelian(jsonb) to authenticated;

-- ---------- 0004_view_daftar.sql ----------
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

-- ---------- 0005_kunci_fungsi.sql ----------
-- Fungsi internal (trigger dan pengecek hak akses) tidak boleh dipanggil langsung lewat API.
revoke execute on function public.buat_invoice() from public, anon, authenticated;
revoke execute on function public.cek_sisa_stok() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.jaga_pemilik_terakhir() from public, anon, authenticated;
revoke execute on function public.sentuh_updated_at() from public, anon, authenticated;

revoke execute on function public.is_anggota() from public, anon;
revoke execute on function public.is_pemilik() from public, anon;
grant execute on function public.is_anggota() to authenticated;
grant execute on function public.is_pemilik() to authenticated;

revoke execute on function public.simpan_order(jsonb) from public, anon;
revoke execute on function public.simpan_pembelian(jsonb) from public, anon;

alter function public.sentuh_updated_at() set search_path = public;

-- ---------- 0006_satuan_rol.sql ----------
-- Kain boleh dicatat per rol bila beratnya tidak diketahui.
alter table public.material_lots drop constraint if exists material_lots_satuan_check;
alter table public.material_lots add constraint material_lots_satuan_check check (satuan in ('kg', 'pcs', 'meter', 'rol'));

-- 0007_tanda_tangan.sql
-- Tanda tangan di invoice: nama penanda tangan + gambar tanda tangan
alter table public.pengaturan add column if not exists penandatangan text;
alter table public.pengaturan add column if not exists ttd_path text;

create or replace function public.invoice_publik(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invoice', jsonb_build_object('nomor', i.nomor, 'tgl_terbit', i.tgl_terbit),
    'order', jsonb_build_object('kode', r.kode, 'tgl_order', r.tgl_order, 'total_pcs', r.total_pcs,
                                'tagihan', r.tagihan, 'dibayar', r.dibayar, 'sisa', r.sisa),
    'customer', jsonb_build_object('nama', c.nama, 'kota', c.kota, 'alamat', c.alamat, 'no_wa', c.no_wa),
    'usaha', (select jsonb_build_object('nama_usaha', nama_usaha, 'alamat', alamat, 'no_wa', no_wa,
                     'email', email, 'bank', bank, 'no_rekening', no_rekening, 'atas_nama', atas_nama,
                     'logo_path', logo_path, 'catatan_invoice', catatan_invoice,
                     'penandatangan', penandatangan, 'ttd_path', ttd_path)
              from public.pengaturan where id = 1),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nama_barang', it.nama_barang, 'warna', it.warna, 'lengan', it.lengan, 'bahan', it.bahan,
        'ukuran', (select coalesce(jsonb_agg(jsonb_build_object('ukuran', s.ukuran, 'qty', s.qty,
                       'harga_satuan', s.harga_satuan) order by s.urutan), '[]'::jsonb)
                   from public.order_item_sizes s where s.item_id = it.id and s.qty > 0)
      ) order by it.urutan)
      from public.order_items it where it.order_id = o.id), '[]'::jsonb),
    'payments', coalesce((
      select jsonb_agg(jsonb_build_object('tgl', p.tgl, 'nominal', p.nominal, 'jenis', p.jenis,
                                          'metode', p.metode) order by p.tgl, p.created_at)
      from public.payments p where p.order_id = o.id), '[]'::jsonb)
  )
  from public.invoices i
  join public.orders o on o.id = i.order_id
  join (
    select o2.id, o2.kode, o2.tgl_order,
      coalesce(sum(s.qty), 0)::int as total_pcs,
      coalesce(sum(s.qty * s.harga_satuan), 0)::bigint as tagihan,
      (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id)::bigint as dibayar,
      (coalesce(sum(s.qty * s.harga_satuan), 0)
        - (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id))::bigint as sisa
    from public.orders o2
    left join public.order_items it on it.order_id = o2.id
    left join public.order_item_sizes s on s.item_id = it.id
    group by o2.id
  ) r on r.id = o.id
  left join public.customers c on c.id = o.customer_id
  where i.token = p_token and o.status <> 'batal';
$$;

grant execute on function public.invoice_publik(uuid) to anon, authenticated;

-- 0008_hpp_reject.sql
-- HPP per pcs (kain + rib + jahit) dan catatan barang sisa/rusak/reject per order.

-- 1. HPP standar per jenis lengan (diatur di Pengaturan) dan HPP per item order.
alter table public.pengaturan
  add column if not exists hpp_pendek bigint check (hpp_pendek >= 0),
  add column if not exists hpp_panjang bigint check (hpp_panjang >= 0),
  add column if not exists hpp_tanpa bigint check (hpp_tanpa >= 0);

alter table public.order_items
  add column if not exists hpp_per_pcs bigint check (hpp_per_pcs >= 0);

-- 2. Barang sisa, rusak, reject: dicatat per order, tidak masuk tagihan customer.
--    Nama barang disimpan sebagai teks karena item order dibuat ulang saat order diubah.
create table if not exists public.order_rejects (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  tgl date not null default current_date,
  jenis text not null default 'reject' check (jenis in ('sisa', 'rusak', 'reject')),
  nama_barang text,
  ukuran text,
  qty int not null check (qty > 0),
  catatan text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_rejects_order_idx on public.order_rejects(order_id);

alter table public.order_rejects enable row level security;
create policy baca on public.order_rejects for select to authenticated using (public.is_anggota());
create policy tambah on public.order_rejects for insert to authenticated with check (public.is_anggota());
create policy ubah on public.order_rejects for update to authenticated
  using (public.is_pemilik() or created_by = auth.uid()) with check (public.is_anggota());
create policy hapus on public.order_rejects for delete to authenticated
  using (public.is_pemilik() or created_by = auth.uid());

-- 3. Simpan order ikut menyimpan HPP per pcs.
create or replace function public.simpan_order(payload jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid := nullif(payload ->> 'id', '')::uuid;
  v_customer uuid := nullif(payload ->> 'customer_id', '')::uuid;
  v_item jsonb;
  v_item_id uuid;
  v_size jsonb;
  v_i int := 0;
  v_j int;
  v_lengan text;
  v_hpp bigint;
begin
  if coalesce(trim(payload ->> 'kode'), '') = '' then
    raise exception 'Kode order wajib diisi.';
  end if;
  if jsonb_array_length(coalesce(payload -> 'items', '[]'::jsonb)) = 0 then
    raise exception 'Order harus punya minimal satu item.';
  end if;

  if v_customer is null and coalesce(trim(payload -> 'customer_baru' ->> 'nama'), '') <> '' then
    insert into customers (nama, kota, no_wa)
    values (trim(payload -> 'customer_baru' ->> 'nama'),
            nullif(trim(payload -> 'customer_baru' ->> 'kota'), ''),
            nullif(trim(payload -> 'customer_baru' ->> 'no_wa'), ''))
    returning id into v_customer;
  end if;

  if v_id is null then
    insert into orders (kode, customer_id, tgl_order, target_selesai, status, biaya_maklun_per_pcs, catatan)
    values (trim(payload ->> 'kode'), v_customer,
            coalesce(nullif(payload ->> 'tgl_order', '')::date, current_date),
            nullif(payload ->> 'target_selesai', '')::date,
            coalesce(nullif(payload ->> 'status', ''), 'draft'),
            coalesce(nullif(payload ->> 'biaya_maklun_per_pcs', '')::bigint, 0),
            nullif(trim(payload ->> 'catatan'), ''))
    returning id into v_id;
  else
    update orders set
      kode = trim(payload ->> 'kode'),
      customer_id = v_customer,
      tgl_order = coalesce(nullif(payload ->> 'tgl_order', '')::date, tgl_order),
      target_selesai = nullif(payload ->> 'target_selesai', '')::date,
      status = coalesce(nullif(payload ->> 'status', ''), status),
      biaya_maklun_per_pcs = coalesce(nullif(payload ->> 'biaya_maklun_per_pcs', '')::bigint, 0),
      catatan = nullif(trim(payload ->> 'catatan'), '')
    where id = v_id;
    if not found then
      raise exception 'Order tidak ditemukan atau Anda tidak punya akses.';
    end if;
    delete from order_items where order_id = v_id;
  end if;

  for v_item in select * from jsonb_array_elements(payload -> 'items') loop
    v_i := v_i + 1;
    if coalesce(trim(v_item ->> 'nama_barang'), '') = '' then
      raise exception 'Nama barang pada item ke-% wajib diisi.', v_i;
    end if;
    v_lengan := coalesce(nullif(v_item ->> 'lengan', ''), 'pendek');
    -- HPP per pcs: dari isian order (0/kosong = belum diisi). Kalau formulir tidak mengirim HPP sama sekali,
    -- pakai HPP standar sesuai lengan.
    v_hpp := nullif(nullif(v_item ->> 'hpp_per_pcs', '')::bigint, 0);
    if not (v_item ? 'hpp_per_pcs') then
      select nullif(case v_lengan when 'panjang' then hpp_panjang when 'tanpa' then hpp_tanpa else hpp_pendek end, 0)
        into v_hpp from pengaturan where id = 1;
    end if;
    insert into order_items (order_id, nama_barang, warna, lengan, bahan, urutan, hpp_per_pcs)
    values (v_id, trim(v_item ->> 'nama_barang'), nullif(trim(v_item ->> 'warna'), ''),
            v_lengan, nullif(trim(v_item ->> 'bahan'), ''), v_i, v_hpp)
    returning id into v_item_id;

    v_j := 0;
    for v_size in select * from jsonb_array_elements(coalesce(v_item -> 'ukuran', '[]'::jsonb)) loop
      v_j := v_j + 1;
      if coalesce(trim(v_size ->> 'ukuran'), '') <> '' then
        insert into order_item_sizes (item_id, ukuran, qty, harga_satuan, urutan)
        values (v_item_id, upper(trim(v_size ->> 'ukuran')),
                coalesce(nullif(v_size ->> 'qty', '')::int, 0),
                coalesce(nullif(v_size ->> 'harga_satuan', '')::bigint, 0), v_j);
      end if;
    end loop;
  end loop;

  return v_id;
end;
$$;

-- 4. Laba per order. Kalau HPP per pcs sudah diisi, laba = tagihan - HPP x pcs - biaya produksi lain
--    - pengeluaran (bahan terpakai & maklun tidak dihitung lagi karena sudah termasuk di HPP).
--    Kalau belum diisi, tetap pakai hitungan bahan terpakai + maklun seperti sebelumnya.
--    Barang reject hanya dicatat (pcs_reject), tidak mengurangi laba.
create or replace view public.v_order_laba with (security_invoker = true) as
select
  r.id, r.kode, r.status, r.tgl_order, r.customer_nama, r.total_pcs, r.tagihan, r.dibayar, r.sisa,
  coalesce(b.nilai, 0)::bigint as biaya_bahan,
  (o.biaya_maklun_per_pcs * r.total_pcs)::bigint as biaya_maklun,
  coalesce(k.nilai, 0)::bigint as biaya_lain,
  coalesce(e.nilai, 0)::bigint as pengeluaran,
  (case when coalesce(h.pakai, false) then coalesce(h.nilai, 0) + coalesce(k.nilai, 0)
        else coalesce(b.nilai, 0) + o.biaya_maklun_per_pcs * r.total_pcs + coalesce(k.nilai, 0) end)::bigint as hpp,
  (r.tagihan
     - case when coalesce(h.pakai, false) then coalesce(h.nilai, 0) + coalesce(k.nilai, 0)
            else coalesce(b.nilai, 0) + o.biaya_maklun_per_pcs * r.total_pcs + coalesce(k.nilai, 0) end
     - coalesce(e.nilai, 0))::bigint as laba,
  coalesce(h.pakai, false) as pakai_hpp,
  coalesce(h.nilai, 0)::bigint as hpp_isian,
  coalesce(h.item_tanpa, 0)::int as item_tanpa_hpp,
  (coalesce(b.nilai, 0) + o.biaya_maklun_per_pcs * r.total_pcs)::bigint as biaya_bahan_maklun,
  coalesce(x.pcs, 0)::int as pcs_reject
from public.v_order_ringkas r
join public.orders o on o.id = r.id
left join lateral (
  select round(sum(u.jumlah * l.harga / l.jumlah_awal)) as nilai
  from public.material_usages u join public.material_lots l on l.id = u.lot_id
  where u.order_id = r.id
) b on true
left join lateral (
  select sum(case when c.cara_hitung = 'per_pcs' then c.nominal * r.total_pcs else c.nominal end) as nilai
  from public.order_costs c where c.order_id = r.id
) k on true
left join lateral (
  select sum(nominal) as nilai from public.expenses where order_id = r.id
) e on true
left join lateral (
  select bool_or(it.hpp_per_pcs is not null) as pakai,
         sum(s.qty * it.hpp_per_pcs) as nilai,
         count(distinct it.id) filter (where it.hpp_per_pcs is null and s.qty > 0) as item_tanpa
  from public.order_items it join public.order_item_sizes s on s.item_id = it.id
  where it.order_id = r.id
) h on true
left join lateral (
  select sum(qty) as pcs from public.order_rejects where order_id = r.id
) x on true
where public.is_pemilik();

grant select on public.v_order_laba to authenticated;

-- 0009_template_dokumen.sql
-- Template teks invoice & faktur yang bisa diubah pemilik di Pengaturan.
-- Kunci yang tidak diisi memakai teks bawaan di aplikasi.
alter table public.pengaturan add column if not exists template_dokumen jsonb not null default '{}'::jsonb;

create or replace function public.invoice_publik(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invoice', jsonb_build_object('nomor', i.nomor, 'tgl_terbit', i.tgl_terbit),
    'order', jsonb_build_object('kode', r.kode, 'tgl_order', r.tgl_order, 'total_pcs', r.total_pcs,
                                'tagihan', r.tagihan, 'dibayar', r.dibayar, 'sisa', r.sisa),
    'customer', jsonb_build_object('nama', c.nama, 'kota', c.kota, 'alamat', c.alamat, 'no_wa', c.no_wa),
    'usaha', (select jsonb_build_object('nama_usaha', nama_usaha, 'alamat', alamat, 'no_wa', no_wa,
                     'email', email, 'bank', bank, 'no_rekening', no_rekening, 'atas_nama', atas_nama,
                     'logo_path', logo_path, 'catatan_invoice', catatan_invoice,
                     'penandatangan', penandatangan, 'ttd_path', ttd_path,
                     'template', template_dokumen)
              from public.pengaturan where id = 1),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nama_barang', it.nama_barang, 'warna', it.warna, 'lengan', it.lengan, 'bahan', it.bahan,
        'ukuran', (select coalesce(jsonb_agg(jsonb_build_object('ukuran', s.ukuran, 'qty', s.qty,
                       'harga_satuan', s.harga_satuan) order by s.urutan), '[]'::jsonb)
                   from public.order_item_sizes s where s.item_id = it.id and s.qty > 0)
      ) order by it.urutan)
      from public.order_items it where it.order_id = o.id), '[]'::jsonb),
    'payments', coalesce((
      select jsonb_agg(jsonb_build_object('tgl', p.tgl, 'nominal', p.nominal, 'jenis', p.jenis,
                                          'metode', p.metode) order by p.tgl, p.created_at)
      from public.payments p where p.order_id = o.id), '[]'::jsonb)
  )
  from public.invoices i
  join public.orders o on o.id = i.order_id
  join (
    select o2.id, o2.kode, o2.tgl_order,
      coalesce(sum(s.qty), 0)::int as total_pcs,
      coalesce(sum(s.qty * s.harga_satuan), 0)::bigint as tagihan,
      (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id)::bigint as dibayar,
      (coalesce(sum(s.qty * s.harga_satuan), 0)
        - (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id))::bigint as sisa
    from public.orders o2
    left join public.order_items it on it.order_id = o2.id
    left join public.order_item_sizes s on s.item_id = it.id
    group by o2.id
  ) r on r.id = o.id
  left join public.customers c on c.id = o.customer_id
  where i.token = p_token and o.status <> 'batal';
$$;

grant execute on function public.invoice_publik(uuid) to anon, authenticated;

-- 0010_penandatangan.sql
-- Daftar penanda tangan tersimpan; tiap order bisa memilih penanda tangannya sendiri.
create table if not exists public.penandatangan (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (length(trim(nama)) > 0),
  jabatan text,
  ttd_path text,
  created_at timestamptz not null default now()
);
alter table public.penandatangan enable row level security;
drop policy if exists baca on public.penandatangan;
drop policy if exists tulis on public.penandatangan;
create policy baca on public.penandatangan for select to authenticated using (public.is_anggota());
create policy tulis on public.penandatangan for all to authenticated using (public.is_pemilik()) with check (public.is_pemilik());

alter table public.orders add column if not exists penandatangan_id uuid references public.penandatangan(id) on delete set null;
alter table public.pengaturan add column if not exists penandatangan_default uuid references public.penandatangan(id) on delete set null;

-- Isi awal: pemilik dengan tanda tangan yang sudah ada, plus nama penanda tangan lain yang tersimpan di Pengaturan.
do $$
declare
  v_akhmal uuid;
  v_lain text;
begin
  if not exists (select 1 from public.penandatangan) then
    insert into public.penandatangan (nama, jabatan, ttd_path)
    values ('Akhmal Noer Shobah', 'Pemilik', '/ttd-akhmal.png') returning id into v_akhmal;
    select penandatangan into v_lain from public.pengaturan where id = 1;
    if v_lain is not null and trim(v_lain) <> '' and lower(trim(v_lain)) <> 'akhmal noer shobah' then
      insert into public.penandatangan (nama) values (trim(v_lain));
    end if;
    update public.pengaturan set penandatangan_default = v_akhmal where id = 1;
  end if;
end $$;

create or replace function public.invoice_publik(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invoice', jsonb_build_object('nomor', i.nomor, 'tgl_terbit', i.tgl_terbit),
    'order', jsonb_build_object('penandatangan_id', o.penandatangan_id, 'kode', r.kode, 'tgl_order', r.tgl_order, 'total_pcs', r.total_pcs,
                                'tagihan', r.tagihan, 'dibayar', r.dibayar, 'sisa', r.sisa),
    'customer', jsonb_build_object('nama', c.nama, 'kota', c.kota, 'alamat', c.alamat, 'no_wa', c.no_wa),
    'usaha', (select jsonb_build_object('nama_usaha', p.nama_usaha, 'alamat', p.alamat, 'no_wa', p.no_wa,
                     'email', p.email, 'bank', p.bank, 'no_rekening', p.no_rekening, 'atas_nama', p.atas_nama,
                     'logo_path', p.logo_path, 'catatan_invoice', p.catatan_invoice,
                     'penandatangan', coalesce(sg.nama, p.penandatangan),
                     'penandatangan_jabatan', sg.jabatan,
                     'ttd_path', case when sg.id is not null then sg.ttd_path else p.ttd_path end,
                     'template', p.template_dokumen)
              from public.pengaturan p
              left join public.penandatangan sg on sg.id = coalesce(o.penandatangan_id, p.penandatangan_default)
              where p.id = 1),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nama_barang', it.nama_barang, 'warna', it.warna, 'lengan', it.lengan, 'bahan', it.bahan,
        'ukuran', (select coalesce(jsonb_agg(jsonb_build_object('ukuran', s.ukuran, 'qty', s.qty,
                       'harga_satuan', s.harga_satuan) order by s.urutan), '[]'::jsonb)
                   from public.order_item_sizes s where s.item_id = it.id and s.qty > 0)
      ) order by it.urutan)
      from public.order_items it where it.order_id = o.id), '[]'::jsonb),
    'payments', coalesce((
      select jsonb_agg(jsonb_build_object('tgl', p.tgl, 'nominal', p.nominal, 'jenis', p.jenis,
                                          'metode', p.metode) order by p.tgl, p.created_at)
      from public.payments p where p.order_id = o.id), '[]'::jsonb)
  )
  from public.invoices i
  join public.orders o on o.id = i.order_id
  join (
    select o2.id, o2.kode, o2.tgl_order,
      coalesce(sum(s.qty), 0)::int as total_pcs,
      coalesce(sum(s.qty * s.harga_satuan), 0)::bigint as tagihan,
      (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id)::bigint as dibayar,
      (coalesce(sum(s.qty * s.harga_satuan), 0)
        - (select coalesce(sum(nominal), 0) from public.payments where order_id = o2.id))::bigint as sisa
    from public.orders o2
    left join public.order_items it on it.order_id = o2.id
    left join public.order_item_sizes s on s.item_id = it.id
    group by o2.id
  ) r on r.id = o.id
  left join public.customers c on c.id = o.customer_id
  where i.token = p_token and o.status <> 'batal';
$$;

grant execute on function public.invoice_publik(uuid) to anon, authenticated;

-- 0011_modal_usaha.sql
-- Modal usaha: pengeluaran untuk membangun usaha (tempat cutting, alat sablon, mesin, renovasi).
-- Tidak dibebankan ke order dan tidak mengurangi laba order; ikut tercatat di arus kas.
create table if not exists public.modal_usaha (
  id uuid primary key default gen_random_uuid(),
  tgl date not null default current_date,
  nama text not null check (length(trim(nama)) > 0),
  kategori text not null default 'alat' check (kategori in ('tempat', 'mesin', 'alat', 'perlengkapan', 'renovasi', 'lainnya')),
  nominal bigint not null check (nominal > 0),
  catatan text,
  foto_nota text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists modal_usaha_tgl_idx on public.modal_usaha(tgl);

alter table public.modal_usaha enable row level security;
drop policy if exists pemilik on public.modal_usaha;
create policy pemilik on public.modal_usaha for all to authenticated using (public.is_pemilik()) with check (public.is_pemilik());

-- 0012_dokumen_order.sql
-- Dokumen per order, mis. faktur yang sudah ditandatangani customer di atas meterai (foto/scan/PDF).
create table if not exists public.dokumen_order (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  jenis text not null default 'faktur_ttd' check (jenis in ('faktur_ttd', 'lainnya')),
  path text not null,
  nama_file text,
  tipe text,
  tgl_diterima date not null default current_date,
  catatan text,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists dokumen_order_order_idx on public.dokumen_order(order_id);

alter table public.dokumen_order enable row level security;
drop policy if exists pemilik on public.dokumen_order;
create policy pemilik on public.dokumen_order for all to authenticated using (public.is_pemilik()) with check (public.is_pemilik());
