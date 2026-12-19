import Link from 'next/link'
import { Plus } from 'lucide-react'
import { wajibPemilik } from '@/lib/auth'
import { tanggalPendek } from '@/lib/format'
import { KATEGORI_MODAL, labelDari } from '@/lib/konstanta'
import { Judul, Kosong, Ringkas, TombolLink, Uang } from '@/components/ui'
import { TombolHapus } from '@/components/form'
import { hapusModal } from './actions'

export const metadata = { title: 'Modal usaha' }

export default async function DaftarModal({ searchParams }: { searchParams: Promise<{ kategori?: string; tahun?: string }> }) {
  const sp = await searchParams
  const { supabase } = await wajibPemilik()
  const { data } = await supabase.from('modal_usaha').select('*').order('tgl', { ascending: false }).order('created_at', { ascending: false })
  const semua = data ?? []
  const tahunAda = [...new Set(semua.map((r) => String(r.tgl).slice(0, 4)))].sort().reverse()
  const tahun = sp.tahun && tahunAda.includes(sp.tahun) ? sp.tahun : ''
  const diTahun = tahun ? semua.filter((r) => String(r.tgl).startsWith(tahun)) : semua
  const rows = sp.kategori ? diTahun.filter((r) => r.kategori === sp.kategori) : diTahun
  const jumlah = (xs: typeof semua) => xs.reduce((a, r) => a + Number(r.nominal), 0)
  const perKategori = KATEGORI_MODAL.map((k) => ({ ...k, total: jumlah(diTahun.filter((r) => r.kategori === k.value)) })).filter((k) => k.total > 0)
  const terbesar = [...perKategori].sort((a, b) => b.total - a.total)[0]

  const foto = rows.filter((r) => r.foto_nota).map((r) => r.foto_nota as string)
  const { data: url } = foto.length ? await supabase.storage.from('nota').createSignedUrls(foto, 3600) : { data: [] }
  const urlDari = (p: string) => url?.find((u) => u.path === p)?.signedUrl ?? undefined
  const href = (o: { kategori?: string; tahun?: string }) => {
    const q = new URLSearchParams()
    if (o.tahun) q.set('tahun', o.tahun)
    if (o.kategori) q.set('kategori', o.kategori)
    return `/modal${q.size ? `?${q}` : ''}`
  }
  const chip =
    'flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-muted hover:text-ink aria-[current=page]:border-indigo aria-[current=page]:bg-indigo aria-[current=page]:text-white'

  return (
    <>
      <Judul
        judul="Modal usaha"
        sub="Uang untuk membangun usaha: tempat cutting, alat sablon, mesin, renovasi. Tidak dibebankan ke order dan tidak mengurangi laba order, tapi ikut tercatat di Arus kas."
        aksi={
          <TombolLink href="/modal/baru">
            <Plus size={18} aria-hidden /> Catat modal
          </TombolLink>
        }
      />

      {semua.length > 0 && (
        <>
          <Ringkas
            items={[
              {
                label: tahun ? `Total modal ${tahun}` : 'Total modal seluruhnya',
                nilai: <Uang nilai={jumlah(diTahun)} nada="keluar" />,
                ket: `${diTahun.length} catatan`,
              },
              ...(terbesar ? [{ label: 'Paling banyak untuk', nilai: terbesar.label, ket: <Uang nilai={terbesar.total} /> }] : []),
            ]}
          />
          <div className="my-4 flex flex-col gap-2">
            {tahunAda.length > 1 && (
              <nav aria-label="Saring tahun" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <ul className="flex w-max gap-1.5">
                  {['', ...tahunAda].map((t) => (
                    <li key={t || 'semua'}>
                      <Link
                        href={href({ tahun: t || undefined, kategori: sp.kategori })}
                        aria-current={tahun === t ? 'page' : undefined}
                        className={chip}
                      >
                        {t || 'Semua tahun'}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <nav aria-label="Saring kategori" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <ul className="flex w-max gap-1.5">
                {[{ value: '', label: 'Semua', total: jumlah(diTahun) }, ...perKategori].map((k) => (
                  <li key={k.value || 'semua'}>
                    <Link
                      href={href({ tahun: tahun || undefined, kategori: k.value || undefined })}
                      aria-current={(sp.kategori ?? '') === k.value ? 'page' : undefined}
                      className={chip}
                    >
                      {k.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </>
      )}

      {rows.length === 0 ? (
        <Kosong
          judul="Belum ada modal usaha yang dicatat"
          isi="Catat setiap pengeluaran untuk membangun usaha, misalnya membuat tempat cutting atau membeli alat sablon, supaya total modalmu terlihat."
          aksi={<TombolLink href="/modal/baru">Catat modal</TombolLink>}
        />
      ) : (
        <ul className="panel divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {r.nama} <span className="text-sm font-normal text-muted">· {labelDari(KATEGORI_MODAL, r.kategori)}</span>
                </p>
                <p className="text-sm text-muted">
                  {tanggalPendek(r.tgl)}
                  {r.catatan ? ` · ${r.catatan}` : ''}
                  {r.foto_nota && urlDari(r.foto_nota) && (
                    <>
                      {' · '}
                      <a href={urlDari(r.foto_nota)} target="_blank" rel="noreferrer" className="font-semibold text-indigo hover:underline">
                        Nota
                      </a>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Uang nilai={r.nominal} nada="keluar" className="font-semibold" />
                <TombolHapus kecil aksi={hapusModal.bind(null, r.id)} konfirmasi={`Hapus catatan ${r.nama}?`} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
