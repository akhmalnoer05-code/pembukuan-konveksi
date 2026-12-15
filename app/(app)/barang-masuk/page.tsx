import Link from 'next/link'
import { Plus } from 'lucide-react'
import { sesi } from '@/lib/auth'
import { tanggalPendek } from '@/lib/format'
import { Judul, Kosong, Lencana, TombolLink, Uang } from '@/components/ui'

export const metadata = { title: 'Barang masuk' }

export default async function DaftarBarangMasuk({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams
  const { supabase } = await sesi()
  let q = supabase.from('v_pembelian').select('*').order('tgl', { ascending: false }).order('created_at', { ascending: false }).limit(200)
  if (sp.status === 'belum_lunas') q = q.eq('status_bayar', 'belum_lunas')
  const { data } = await q
  const rows = data ?? []
  return (
    <>
      <Judul
        judul="Barang masuk"
        sub="Nota pembelian kain, rib, dan bahan lain."
        aksi={
          <TombolLink href="/barang-masuk/baru">
            <Plus size={18} aria-hidden /> Catat barang masuk
          </TombolLink>
        }
      />
      <nav aria-label="Saring status bayar" className="mb-4">
        <ul className="flex gap-1.5">
          {[
            { v: '', l: 'Semua' },
            { v: 'belum_lunas', l: 'Belum lunas ke supplier' },
          ].map((f) => (
            <li key={f.v}>
              <Link
                href={f.v ? `/barang-masuk?status=${f.v}` : '/barang-masuk'}
                aria-current={(sp.status ?? '') === f.v ? 'page' : undefined}
                className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-muted hover:text-ink aria-[current=page]:border-indigo aria-[current=page]:bg-indigo aria-[current=page]:text-white"
              >
                {f.l}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {rows.length === 0 ? (
        <Kosong judul="Belum ada barang masuk" isi="Catat setiap pembelian kain per rol supaya stok dan modal order bisa dihitung." aksi={<TombolLink href="/barang-masuk/baru">Catat barang masuk</TombolLink>} />
      ) : (
        <ul className="panel divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/barang-masuk/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-ground">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {r.supplier_nama ?? 'Tanpa supplier'}
                    {r.status_bayar === 'belum_lunas' && <Lencana nada="waspada">Belum lunas</Lencana>}
                  </p>
                  <p className="truncate text-sm text-muted">
                    {tanggalPendek(r.tgl)} · {r.jumlah_baris} baris · {r.ringkasan}
                  </p>
                </div>
                <Uang nilai={r.total} nada="keluar" className="font-semibold" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
