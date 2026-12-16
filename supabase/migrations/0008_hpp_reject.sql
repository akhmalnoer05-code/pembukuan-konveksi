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
