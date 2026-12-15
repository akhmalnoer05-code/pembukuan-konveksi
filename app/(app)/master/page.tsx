import { sesi } from '@/lib/auth'
import { JENIS_SUPPLIER, labelDari } from '@/lib/konstanta'
import { Bagian, Judul, Kosong, Tab } from '@/components/ui'
import { BarisMaster, FormTambah } from './form'

export const metadata = { title: 'Customer & supplier' }

const TAB = [
  { kunci: 'customer', label: 'Customer' },
  { kunci: 'supplier', label: 'Supplier & maklun' },
  { kunci: 'kategori', label: 'Kategori pengeluaran' },
] as const

export default async function Master({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await searchParams
  const tab = (TAB.find((t) => t.kunci === sp.tab)?.kunci ?? 'customer') as (typeof TAB)[number]['kunci']
  const { supabase, pemilik } = await sesi()

  const tabel = { customer: 'customers', supplier: 'suppliers', kategori: 'kategori_pengeluaran' }[tab]
  const urut = tab === 'kategori' ? 'urutan' : 'nama'
  const { data } = await supabase.from(tabel).select('*').order(urut).order('nama')
  const rows = (data ?? []) as Record<string, string | number | null>[]
  const bolehTambah = pemilik || tab === 'supplier'

  return (
    <>
      <Judul judul="Customer & supplier" sub="Data yang dipakai berulang di order, barang masuk, dan pengeluaran." />
      <Tab aktif={tab} items={TAB.map((t) => ({ ...t, href: `/master?tab=${t.kunci}` }))} />
      <div className="flex flex-col gap-4">
        {bolehTambah && (
          <Bagian judul={tab === 'customer' ? 'Tambah customer' : tab === 'supplier' ? 'Tambah supplier' : 'Tambah kategori'}>
            <FormTambah jenis={tab} label="Tambah" />
          </Bagian>
        )}
        <Bagian judul={`${rows.length} ${tab === 'kategori' ? 'kategori' : tab}`}>
          {rows.length === 0 ? (
            <Kosong judul="Belum ada data" />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <BarisMaster
                  key={String(r.id)}
                  jenis={tab}
                  r={r}
                  bolehUbah={pemilik}
                  judul={String(r.nama)}
                  sub={
                    tab === 'customer'
                      ? [r.kota, r.no_wa, r.alamat].filter(Boolean).join(' · ')
                      : tab === 'supplier'
                        ? [labelDari(JENIS_SUPPLIER, String(r.jenis)), r.kontak].filter(Boolean).join(' · ')
                        : undefined
                  }
                />
              ))}
            </ul>
          )}
        </Bagian>
      </div>
    </>
  )
}
