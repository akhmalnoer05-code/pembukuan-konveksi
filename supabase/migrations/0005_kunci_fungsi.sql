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
