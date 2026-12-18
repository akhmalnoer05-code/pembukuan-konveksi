import { sesi } from '@/lib/auth'
import { logoUsaha, urlLogo } from '@/lib/logo'
import { Bagian, Judul } from '@/components/ui'
import { BarisPengguna, DaftarPenanda, FormHpp, FormPassword, FormTambahPengguna, FormTemplate, FormUsaha } from './form'
import { gabungTemplate } from '@/lib/template-dokumen'

export const metadata = { title: 'Pengaturan' }

export default async function Pengaturan() {
  const { supabase, pemilik, user, profil } = await sesi()
  const [{ data: usaha }, { data: pengguna }] = await Promise.all([
    supabase.from('pengaturan').select('*').eq('id', 1).maybeSingle(),
    pemilik ? supabase.from('profiles').select('id, nama, email, peran, aktif').order('created_at') : Promise.resolve({ data: [] }),
  ])
  const logoUrl = logoUsaha(supabase, usaha?.logo_path)
  const { data: penanda } = await supabase.from('penandatangan').select('id, nama, jabatan, ttd_path').order('created_at')

  return (
    <>
      <Judul judul="Pengaturan" sub={pemilik ? 'Data usaha untuk invoice, akun staf, dan password.' : `Masuk sebagai ${profil.nama || profil.email} (staf).`} />
      <div className="flex flex-col gap-4">
        {pemilik && usaha && (
          <Bagian judul="Data usaha">
            <FormUsaha u={usaha} logoUrl={logoUrl} />
          </Bagian>
        )}
        {pemilik && usaha && (
          <Bagian judul="Penanda tangan invoice & faktur">
            <DaftarPenanda
              daftar={(penanda ?? []).map((p) => ({ ...p, ttdUrl: urlLogo(supabase, p.ttd_path) }))}
              bawaan={usaha.penandatangan_default ?? null}
            />
          </Bagian>
        )}
        {pemilik && usaha && (
          <div id="template" className="scroll-mt-6">
            <Bagian judul="Template invoice & faktur">
              <FormTemplate t={gabungTemplate(usaha.template_dokumen)} />
            </Bagian>
          </div>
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
