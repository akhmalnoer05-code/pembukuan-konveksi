import { redirect } from 'next/navigation'
import { Navigasi } from '@/components/nav'
import { sesi } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

async function keluar() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, profil, pemilik } = await sesi()
  const { data: usaha } = await supabase.from('pengaturan').select('nama_usaha').eq('id', 1).maybeSingle()
  return (
    <div className="min-h-dvh">
      <Navigasi pemilik={pemilik} nama={profil.nama || profil.email || 'Pengguna'} namaUsaha={usaha?.nama_usaha ?? 'Konveksi'} keluar={keluar} />
      <div className="lg:pl-60">
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">{children}</main>
      </div>
    </div>
  )
}
