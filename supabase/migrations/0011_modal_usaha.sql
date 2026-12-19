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
