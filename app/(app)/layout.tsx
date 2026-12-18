import { gabungTemplate } from '@/lib/template-dokumen'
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
  const { data: usaha } = await supabase.from('pengaturan').select('nama_usaha, template_dokumen').eq('id', 1).maybeSingle()
  return (
    <div className="min-h-dvh">
      <Navigasi pemilik={pemilik} nama={profil.nama || profil.email || 'Pengguna'} namaUsaha={usaha?.nama_usaha ?? 'Konveksi'} keluar={keluar} />
      <div className="lg:pl-60 print:pl-0">
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
          {children}
          <footer className="no-print mt-12 flex justify-end">
            <div className="flex items-center gap-2.5 text-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-relayone.png" alt="RelayOne" width={800} height={398} className="h-5 w-auto" />
              <span className="h-4 w-px bg-line-strong" aria-hidden />
              <p className="text-xs font-medium tracking-[0.01em] italic">{gabungTemplate(usaha?.template_dokumen).slogan}</p>
            </div>
          </footer>
        </main>
      </div>
    </div>
  )
}
