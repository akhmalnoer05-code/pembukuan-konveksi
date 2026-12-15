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
