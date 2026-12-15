import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { sesi } from '@/lib/auth'
import { STATUS_ORDER } from '@/lib/konstanta'
import { tanggalPendek } from '@/lib/format'
import { Judul, Kosong, StatusOrder, TombolLink, Uang } from '@/components/ui'

export const metadata = { title: 'Order' }

export default async function DaftarOrder({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams
  const { supabase, pemilik } = await sesi()
  const status = STATUS_ORDER.some((s) => s.value === sp.status) ? sp.status : sp.status === 'semua' ? 'semua' : 'berjalan'
  const q = (sp.q ?? '').trim()

  let query = supabase
    .from('v_order_ringkas')
    .select('id, kode, status, tgl_order, target_selesai, customer_nama, total_pcs, tagihan, dibayar, sisa')
    .order('tgl_order', { ascending: false })
    .limit(200)
  if (status === 'berjalan') query = query.in('status', ['draft', 'produksi', 'siap_kirim', 'dikirim'])
  else if (status !== 'semua') query = query.eq('status', status!)
  if (q) query = query.or(`kode.ilike.%${q.replace(/[%,()]/g, '')}%,customer_nama.ilike.%${q.replace(/[%,()]/g, '')}%`)
  const { data } = await query
  const orders = data ?? []

  const filter = [
    { v: 'berjalan', l: 'Berjalan' },
    ...STATUS_ORDER.map((s) => ({ v: s.value as string, l: s.label })),
    { v: 'semua', l: 'Semua' },
  ]
  const href = (v: string) => `/order?status=${v}${q ? `&q=${encodeURIComponent(q)}` : ''}`

  return (
    <>
      <Judul
        judul="Order"
        sub="Semua pesanan customer beserta tagihan dan sisa pembayarannya."
        aksi={
          pemilik ? (
            <TombolLink href="/order/baru">
              <Plus size={18} aria-hidden /> Order baru
            </TombolLink>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <form className="relative max-w-md" role="search">
          <input type="hidden" name="status" value={status} />
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Cari kode order atau customer" aria-label="Cari order" className="field-input pl-10" />
        </form>
        <nav aria-label="Saring status" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-1.5">
            {filter.map((f) => (
              <li key={f.v}>
                <Link
                  href={href(f.v)}
                  aria-current={f.v === status ? 'page' : undefined}
                  className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-muted hover:text-ink aria-[current=page]:border-indigo aria-[current=page]:bg-indigo aria-[current=page]:text-white"
                >
                  {f.l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {orders.length === 0 ? (
        <Kosong
          judul={q ? `Tidak ada order yang cocok dengan "${q}"` : 'Belum ada order di sini'}
          isi={q ? 'Coba kata kunci lain atau pilih "Semua".' : 'Buat order pertama untuk mulai mencatat tagihan, bahan, dan biaya.'}
          aksi={pemilik && !q ? <TombolLink href="/order/baru">Buat order</TombolLink> : undefined}
        />
      ) : (
        <div className="panel overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="hidden border-b border-line bg-ground/60 text-xs text-muted sm:table-header-group">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Order</th>
                <th className="px-4 py-2.5 font-semibold">Customer</th>
                <th className="px-4 py-2.5 font-semibold">Tanggal</th>
                <th className="px-4 py-2.5 text-right font-semibold">Pcs</th>
                {pemilik && <th className="px-4 py-2.5 text-right font-semibold">Tagihan</th>}
                {pemilik && <th className="px-4 py-2.5 text-right font-semibold">Sisa</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id} className="relative block hover:bg-ground sm:table-row">
                  <td className="block px-4 pt-3 sm:table-cell sm:py-3">
                    <Link href={`/order/${o.id}`} className="font-semibold after:absolute after:inset-0">
                      {o.kode}
                    </Link>
                    <span className="ml-2 align-middle">
                      <StatusOrder status={o.status} />
                    </span>
                  </td>
                  <td className="block px-4 text-muted sm:table-cell sm:py-3 sm:text-ink">{o.customer_nama ?? '–'}</td>
                  <td className="hidden px-4 py-3 text-muted sm:table-cell">{tanggalPendek(o.tgl_order)}</td>
                  <td className="angka hidden px-4 py-3 text-right sm:table-cell">{o.total_pcs}</td>
                  {pemilik && (
                    <td className="block px-4 pb-3 sm:table-cell sm:py-3 sm:text-right">
                      <span className="text-muted sm:hidden">{o.total_pcs} pcs · </span>
                      <Uang nilai={o.tagihan} className="font-medium" />
                    </td>
                  )}
                  {pemilik && (
                    <td className="absolute top-3 right-4 sm:static sm:table-cell sm:px-4 sm:py-3 sm:text-right">
                      {Number(o.sisa) > 0 ? <Uang nilai={o.sisa} nada="keluar" className="font-semibold" /> : <span className="text-xs font-semibold text-masuk">Lunas</span>}
                    </td>
                  )}
                  {!pemilik && <td className="block px-4 pb-3 text-muted sm:hidden">{o.total_pcs} pcs</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
