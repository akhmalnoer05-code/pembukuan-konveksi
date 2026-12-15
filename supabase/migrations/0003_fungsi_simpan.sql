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
