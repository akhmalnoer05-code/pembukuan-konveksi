-- Kain boleh dicatat per rol bila beratnya tidak diketahui.
alter table public.material_lots drop constraint if exists material_lots_satuan_check;
alter table public.material_lots add constraint material_lots_satuan_check check (satuan in ('kg', 'pcs', 'meter', 'rol'));
