import type { SupabaseClient } from '@supabase/supabase-js'

/** URL logo usaha: file bawaan website (diawali "/") atau file di bucket Supabase "logo". */
export function urlLogo(supabase: SupabaseClient, path: string | null | undefined): string | null {
  if (!path) return null
  if (path.startsWith('/') || path.startsWith('http')) return path
  return supabase.storage.from('logo').getPublicUrl(path).data.publicUrl
}

/** Logo usaha untuk invoice dan surat: logo dari Pengaturan, atau logo RelayOne bawaan kalau kosong. */
export const LOGO_BAWAAN = '/logo-relayone.png'
export function logoUsaha(supabase: SupabaseClient, path: string | null | undefined): string {
  return urlLogo(supabase, path) ?? LOGO_BAWAAN
}
