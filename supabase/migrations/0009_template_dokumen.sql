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
