import Link from 'next/link'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { sesi } from '@/lib/auth'
import { bulanIni, geserBulan, namaBulan, rentangBulan, tanggalPendek } from '@/lib/format'
import { Judul, Kosong, TombolLink, Uang } from '@/components/ui'
import { TombolHapus } from '@/components/form'
import { hapusPengeluaran } from './actions'

export const metadata = { title: 'Pengeluaran' }

export default async function DaftarPengeluaran({ searchParams }: { searchParams: Promise<{ bulan?: string; kategori?: string }> }) {
  const sp = await searchParams
  const bulan = /^\d{4}-\d{2}$/.test(sp.bulan ?? '') ? sp.bulan! : bulanIni()
  const { dari, sampai } = rentangBulan(bulan)
  const { supabase, pemilik, user } = await sesi()

  let q = supabase.from('v_pengeluaran').select('*').gte('tgl', dari).lt('tgl', sampai).order('tgl', { ascending: false }).order('created_at', { ascending: false })
  if (sp.kategori) q = q.eq('kategori_id', sp.kategori)
  const [{ data }, { data: kategori }] = await Promise.all([q, supabase.from('kategori_pengeluaran').select('id, nama').order('urutan')])
  const rows = data ?? []
  const total = rows.reduce((a, r) => a + Number(r.nominal), 0)
  const foto = rows.filter((r) => r.foto_nota).map((r) => r.foto_nota as string)
  const { data: url } = foto.length ? await supabase.storage.from('nota').createSignedUrls(foto, 3600) : { data: [] }
  const urlDari = (p: string) => url?.find((u) => u.path === p)?.signedUrl ?? undefined

  const href = (b: string, k?: string) => `/pengeluaran?bulan=${b}${k ? `&kategori=${k}` : ''}`

  return (
    <>
      <Judul
        judul="Pengeluaran"
        sub="Pengeluaran operasional per order: bensin, ongkir, transport, dan lainnya."
        aksi={
          <TombolLink href="/pengeluaran/baru">
            <Plus size={18} aria-hidden /> Catat pengeluaran
          </TombolLink>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Link href={href(geserBulan(bulan, -1), sp.kategori)} className="flex size-11 items-center justify-center rounded-[10px] border border-line-strong bg-surface hover:bg-ground" aria-label="Bulan sebelumnya">
            <ChevronLeft size={18} aria-hidden />
          </Link>
          <span className="min-w-32 text-center text-sm font-semibold">{namaBulan(bulan)}</span>
          <Link href={href(geserBulan(bulan, 1), sp.kategori)} className="flex size-11 items-center justify-center rounded-[10px] border border-line-strong bg-surface hover:bg-ground" aria-label="Bulan berikutnya">
            <ChevronRight size={18} aria-hidden />
          </Link>
        </div>
        <p className="text-sm">
          <span className="text-muted">Total </span>
          <Uang nilai={total} nada="keluar" className="text-base font-bold" />
        </p>
      </div>
      <nav aria-label="Saring kategori" className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-1.5">
          {[{ id: '', nama: 'Semua' }, ...(kategori ?? [])].map((k) => (
            <li key={k.id}>
              <Link
                href={href(bulan, k.id || undefined)}
                aria-current={(sp.kategori ?? '') === k.id ? 'page' : undefined}
                className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-muted hover:text-ink aria-[current=page]:border-indigo aria-[current=page]:bg-indigo aria-[current=page]:text-white"
              >
                {k.nama}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {rows.length === 0 ? (
        <Kosong judul={`Belum ada pengeluaran di ${namaBulan(bulan)}`} isi="Catat setiap bensin atau ongkir begitu dibayar supaya laba order akurat." aksi={<TombolLink href="/pengeluaran/baru">Catat pengeluaran</TombolLink>} />
      ) : (
        <ul className="panel divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {r.kategori}{' '}
                  <Link href={`/order/${r.order_id}?tab=pengeluaran`} className="text-sm font-semibold text-indigo hover:underline">
                    {r.order_kode}
                  </Link>
                </p>
                <p className="text-sm text-muted">
                  {tanggalPendek(r.tgl)}
                  {r.catatan ? ` · ${r.catatan}` : ''}
                  {r.dicatat_oleh ? ` · ${r.dicatat_oleh}` : ''}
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
                {(pemilik || r.created_by === user.id) && <TombolHapus kecil aksi={hapusPengeluaran.bind(null, r.id)} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
