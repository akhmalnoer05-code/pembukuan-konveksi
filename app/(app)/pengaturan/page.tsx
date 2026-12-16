import { sesi } from '@/lib/auth'
import { logoUsaha, urlLogo } from '@/lib/logo'
import { Bagian, Judul } from '@/components/ui'
import { BarisPengguna, FormHpp, FormPassword, FormTambahPengguna, FormUsaha } from './form'

export const metadata = { title: 'Pengaturan' }

export default async function Pengaturan() {
  const { supabase, pemilik, user, profil } = await sesi()
  const [{ data: usaha }, { data: pengguna }] = await Promise.all([
    supabase.from('pengaturan').select('*').eq('id', 1).maybeSingle(),
    pemilik ? supabase.from('profiles').select('id, nama, email, peran, aktif').order('created_at') : Promise.resolve({ data: [] }),
  ])
  const logoUrl = logoUsaha(supabase, usaha?.logo_path)
  const ttdUrl = urlLogo(supabase, usaha?.ttd_path)

  return (
    <>
      <Judul judul="Pengaturan" sub={pemilik ? 'Data usaha untuk invoice, akun staf, dan password.' : `Masuk sebagai ${profil.nama || profil.email} (staf).`} />
      <div className="flex flex-col gap-4">
        {pemilik && usaha && (
          <Bagian judul="Data usaha">
            <FormUsaha u={usaha} logoUrl={logoUrl} ttdUrl={ttdUrl} />
          </Bagian>
        )}
        {pemilik && usaha && (
          <Bagian judul="HPP standar per pcs">
            <FormHpp u={usaha} />
          </Bagian>
        )}
        {pemilik && (
          <Bagian judul="Pengguna">
            <ul className="mb-5 divide-y divide-line">
              {(pengguna ?? []).map((p) => (
                <BarisPengguna key={p.id} p={p} saya={p.id === user.id} />
              ))}
            </ul>
            <h3 className="mb-3 font-semibold">Tambah akun staf</h3>
            <FormTambahPengguna siap={Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)} />
          </Bagian>
        )}
        <Bagian judul="Ganti password">
          <FormPassword />
        </Bagian>
      </div>
    </>
  )
}
