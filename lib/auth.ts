import { redirect } from 'next/navigation'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export type Profil = { id: string; nama: string; email: string | null; peran: 'pemilik' | 'staf'; aktif: boolean }

/** Pengguna yang sedang login beserta profilnya. Mengarahkan ke /login bila belum masuk. */
export const sesi = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profil } = await supabase.from('profiles').select('id, nama, email, peran, aktif').eq('id', user.id).maybeSingle()
  if (!profil || !profil.aktif) redirect('/keluar?nonaktif=1')
  return { supabase, user, profil: profil as Profil, pemilik: profil.peran === 'pemilik' }
})

export async function wajibPemilik() {
  const s = await sesi()
  if (!s.pemilik) redirect('/?khusus=pemilik')
  return s
}
