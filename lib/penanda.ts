import type { SupabaseClient } from '@supabase/supabase-js'

/** Daftar penanda tangan + nama penanda tangan bawaan, untuk pilihan per order. */
export async function ambilPenanda(supabase: SupabaseClient) {
  const [{ data: daftar }, { data: p }] = await Promise.all([
    supabase.from('penandatangan').select('id, nama, jabatan').order('created_at'),
    supabase.from('pengaturan').select('penandatangan_default').eq('id', 1).maybeSingle(),
  ])
  const bawaan = (daftar ?? []).find((x) => x.id === p?.penandatangan_default)
  return { daftar: daftar ?? [], namaBawaan: bawaan?.nama ?? null }
}
