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
