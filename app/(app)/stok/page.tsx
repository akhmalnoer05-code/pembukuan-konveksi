import Link from 'next/link'
import { Plus } from 'lucide-react'
import { sesi } from '@/lib/auth'
import { angka, rupiah, tanggalPendek } from '@/lib/format'
import { Judul, Kosong, Lencana, Ringkas, TombolLink, Uang } from '@/components/ui'

export const metadata = { title: 'Stok bahan' }

const BATAS_MENIPIS_KG = 5

export default async function Stok({ searchParams }: { searchParams: Promise<{ semua?: string }> }) {
  const sp = await searchParams
  const semua = sp.semua === '1'
  const { supabase, pemilik } = await sesi()
  let q = supabase.from('v_stok').select('*').order('bahan').order('warna').order('tgl_beli')
  if (!semua) q = q.gt('sisa', 0)
  const { data } = await q
  const lots = data ?? []

  const grup = new Map<string, { bahan: string; warna: string | null; satuan: string; sisa: number; nilai: number; lots: typeof lots }>()
  for (const l of lots) {
    const k = `${l.bahan}|${l.warna ?? ''}|${l.satuan}`
    const g = grup.get(k) ?? { bahan: l.bahan, warna: l.warna, satuan: l.satuan, sisa: 0, nilai: 0, lots: [] as typeof lots }
    g.sisa += Number(l.sisa)
    g.nilai += Number(l.nilai_sisa)
    g.lots.push(l)
    grup.set(k, g)
  }
  const daftar = [...grup.values()]
  const totalNilai = daftar.reduce((a, g) => a + g.nilai, 0)
  const totalKg = daftar.filter((g) => g.satuan === 'kg').reduce((a, g) => a + g.sisa, 0)
  const menipis = daftar.filter((g) => g.satuan === 'kg' && g.sisa > 0 && g.sisa < BATAS_MENIPIS_KG).length

  return (
    <>
      <Judul
        judul="Stok bahan"
        sub="Sisa tiap rol dan bahan. Berkurang otomatis saat dipakai di order."
        aksi={
          <TombolLink href="/barang-masuk/baru">
            <Plus size={18} aria-hidden /> Catat barang masuk
          </TombolLink>
        }
      />
      <div className="mb-5">
        <Ringkas
          items={[
            { label: 'Sisa kain & rib', nilai: <span className="angka">{angka(totalKg)} kg</span> },
            pemilik
              ? { label: 'Nilai stok', nilai: <Uang nilai={totalNilai} /> }
              : { label: 'Menipis', nilai: <span className="angka">{menipis} bahan</span> },
          ]}
        />
      </div>
      <nav aria-label="Saring stok" className="mb-4">
        <ul className="flex gap-1.5">
          {[
            { v: false, l: 'Masih ada' },
            { v: true, l: 'Termasuk yang habis' },
          ].map((f) => (
            <li key={String(f.v)}>
              <Link
                href={f.v ? '/stok?semua=1' : '/stok'}
                aria-current={semua === f.v ? 'page' : undefined}
                className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-muted hover:text-ink aria-[current=page]:border-indigo aria-[current=page]:bg-indigo aria-[current=page]:text-white"
              >
                {f.l}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {daftar.length === 0 ? (
        <Kosong judul="Stok kosong" isi="Bahan yang dicatat di Barang masuk akan muncul di sini, per rol." aksi={<TombolLink href="/barang-masuk/baru">Catat barang masuk</TombolLink>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {daftar.map((g) => {
            const tipis = g.satuan === 'kg' && g.sisa > 0 && g.sisa < BATAS_MENIPIS_KG
            return (
              <section key={`${g.bahan}${g.warna}${g.satuan}`} className="panel p-4">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{g.bahan}</h2>
                    <p className="text-sm text-muted">{g.warna ?? 'Tanpa warna'}</p>
                  </div>
                  <div className="text-right">
                    <p className="angka text-lg font-bold">
                      {angka(g.sisa)} <span className="text-sm font-medium text-muted">{g.satuan}</span>
                    </p>
                    {tipis && <Lencana nada="waspada">Menipis</Lencana>}
                    {g.sisa <= 0 && <Lencana>Habis</Lencana>}
                  </div>
                </div>
                <ul className="divide-y divide-line border-t border-line">
                  {g.lots.map((l) => {
                    const pct = Math.max(0, Math.min(100, (Number(l.sisa) / Number(l.jumlah_awal)) * 100))
                    return (
                      <li key={l.id} className="py-2.5">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <Link href={`/barang-masuk/${l.purchase_id}`} className="font-medium hover:underline">
                            {l.label ?? 'Lot'} · {tanggalPendek(l.tgl_beli)}
                            {l.supplier_nama ? ` · ${l.supplier_nama}` : ''}
                          </Link>
                          <span className="angka whitespace-nowrap text-muted">
                            {angka(l.sisa)} / {angka(l.jumlah_awal)} {l.satuan}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-panel" aria-hidden>
                          <div className="h-full rounded-full bg-indigo" style={{ width: `${pct}%` }} />
                        </div>
                        {pemilik && <p className="angka mt-1 text-xs text-muted">{rupiah(l.harga_per_satuan)}/{l.satuan} · nilai sisa {rupiah(l.nilai_sisa)}</p>}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
