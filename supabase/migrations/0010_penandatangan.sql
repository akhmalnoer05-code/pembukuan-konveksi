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
