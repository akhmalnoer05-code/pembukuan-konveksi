import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FileText, Pencil, Plus } from 'lucide-react'
import { sesi } from '@/lib/auth'
import { angka, rupiah, tanggalPendek } from '@/lib/format'
import { labelDari, JENIS_BAYAR, LENGAN, METODE_BAYAR } from '@/lib/konstanta'
import { Bagian, Judul, Kosong, Lencana, Ringkas, StatusOrder, Tab, TombolLink, Uang } from '@/components/ui'
import { TombolHapus } from '@/components/form'
import { hapusBiaya, hapusOrder, hapusPembayaran, hapusPemakaian } from '../actions'
import { FormBayar, FormBiaya, FormPakaiBahan, PilihStatus } from './komponen'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await sesi()
  const { data } = await supabase.from('orders').select('kode').eq('id', id).maybeSingle()
  return { title: data?.kode ?? 'Order' }
}

export default async function DetailOrder({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const { supabase, pemilik } = await sesi()

  const { data: o } = await supabase.from('v_order_ringkas').select('*').eq('id', id).maybeSingle()
  if (!o) notFound()

  const tabs = [
    { kunci: 'rincian', label: 'Rincian' },
    { kunci: 'bahan', label: 'Bahan' },
    ...(pemilik ? [{ kunci: 'biaya', label: 'Biaya produksi' }] : []),
    { kunci: 'pengeluaran', label: 'Pengeluaran' },
    ...(pemilik ? [{ kunci: 'pembayaran', label: 'Pembayaran' }, { kunci: 'laba', label: 'Laba' }] : []),
  ]
  const tab = tabs.some((t) => t.kunci === sp.tab) ? sp.tab! : 'rincian'

  const [{ data: order }, { data: laba }] = await Promise.all([
    supabase.from('orders').select('biaya_maklun_per_pcs, catatan').eq('id', id).single(),
    pemilik ? supabase.from('v_order_laba').select('*').eq('id', id).maybeSingle() : Promise.resolve({ data: null }),
  ])

  return (
    <>
      <Judul
        kembali="/order"
        judul={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {o.kode} <StatusOrder status={o.status} />
          </span>
        }
        sub={
          <>
            {o.customer_nama ?? 'Tanpa customer'} · dipesan {tanggalPendek(o.tgl_order)}
            {o.target_selesai && <> · target {tanggalPendek(o.target_selesai)}</>}
          </>
        }
        aksi={
          <>
            {pemilik && <PilihStatus id={o.id} status={o.status} />}
            {pemilik && (
              <TombolLink href={`/order/${o.id}/edit`} varian="kedua">
                <Pencil size={16} aria-hidden /> Ubah
              </TombolLink>
            )}
            {pemilik && (
              <TombolLink href={`/order/${o.id}/invoice`} varian="kedua">
                <FileText size={16} aria-hidden /> Invoice
              </TombolLink>
            )}
          </>
        }
      />

      <div className="mb-5">
        {pemilik && laba ? (
          <Ringkas
            items={[
              { label: 'Tagihan', nilai: <Uang nilai={o.tagihan} />, ket: `${angka(o.total_pcs)} pcs` },
              { label: 'Sudah dibayar', nilai: <Uang nilai={o.dibayar} nada="masuk" /> },
              {
                label: 'Sisa tagihan',
                nilai: Number(o.sisa) > 0 ? <Uang nilai={o.sisa} className="text-waspada" /> : <span className="text-masuk">Lunas</span>,
              },
              { label: 'Laba', nilai: <Uang nilai={laba.laba} nada="otomatis" />, ket: Number(o.tagihan) > 0 ? `margin ${Math.round((Number(laba.laba) / Number(o.tagihan)) * 100)}%` : undefined },
            ]}
          />
        ) : (
          <Ringkas items={[{ label: 'Total', nilai: `${angka(o.total_pcs)} pcs` }, { label: 'Invoice', nilai: o.invoice_nomor ?? '–' }]} />
        )}
      </div>

      <Tab aktif={tab} items={tabs.map((t) => ({ ...t, href: `/order/${id}?tab=${t.kunci}` }))} />

      {tab === 'rincian' && <Rincian orderId={id} catatan={order?.catatan} pemilik={pemilik} />}
      {tab === 'bahan' && <Bahan orderId={id} pemilik={pemilik} />}
      {tab === 'biaya' && pemilik && <Biaya orderId={id} pcs={Number(o.total_pcs)} maklun={Number(order?.biaya_maklun_per_pcs ?? 0)} />}
      {tab === 'pengeluaran' && <Pengeluaran orderId={id} />}
      {tab === 'pembayaran' && pemilik && <Pembayaran orderId={id} sisa={Number(o.sisa)} />}
      {tab === 'laba' && pemilik && laba && <Laba l={laba} maklun={Number(order?.biaya_maklun_per_pcs ?? 0)} />}

      {pemilik && tab === 'rincian' && (
        <div className="mt-8 flex justify-end">
          <TombolHapus aksi={hapusOrder.bind(null, id)} label="Hapus order" konfirmasi="Hapus order beserta semua catatannya?" />
        </div>
      )}
    </>
  )
}

async function Rincian({ orderId, catatan, pemilik }: { orderId: string; catatan?: string | null; pemilik: boolean }) {
  const { supabase } = await sesi()
  const { data: items } = await supabase.from('order_items').select('id, nama_barang, warna, lengan, bahan').eq('order_id', orderId).order('urutan')
  const ids = (items ?? []).map((i) => i.id)
  const { data: sizes } = ids.length
    ? await supabase.from('order_item_sizes').select('item_id, ukuran, qty, harga_satuan, urutan').in('item_id', ids).order('urutan')
    : { data: [] }

  return (
    <div className="flex flex-col gap-4">
      {catatan && <p className="rounded-[12px] bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{catatan}</p>}
      {(items ?? []).map((it) => {
        const rows = (sizes ?? []).filter((s) => s.item_id === it.id && Number(s.qty) > 0)
        const pcs = rows.reduce((a, r) => a + Number(r.qty), 0)
        const sub = rows.reduce((a, r) => a + Number(r.qty) * Number(r.harga_satuan), 0)
        return (
          <section key={it.id} className="panel p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">{it.nama_barang}</h2>
              <p className="text-sm text-muted">
                {[it.warna, `lengan ${labelDari(LENGAN, it.lengan).toLowerCase()}`, it.bahan].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr>
                    <th scope="row" className="w-28 pb-2 text-left text-xs font-semibold text-muted">
                      Ukuran
                    </th>
                    {rows.map((r) => (
                      <th key={r.ukuran} className="px-1 pb-2 text-center">
                        <span className="label-ukuran">{r.ukuran}</span>
                      </th>
                    ))}
                    <th className="pb-2 pl-3 text-right text-xs font-semibold text-muted">Total</th>
                  </tr>
                </thead>
                <tbody className="angka">
                  <tr className="border-t border-line">
                    <th scope="row" className="py-2 text-left font-medium text-muted">
                      Jumlah
                    </th>
                    {rows.map((r) => (
                      <td key={r.ukuran} className="px-1 py-2 text-center font-semibold">
                        {r.qty}
                      </td>
                    ))}
                    <td className="py-2 pl-3 text-right font-semibold">{pcs} pcs</td>
                  </tr>
                  {pemilik && (
                    <tr className="border-t border-line">
                      <th scope="row" className="py-2 text-left font-medium text-muted">
                        Harga
                      </th>
                      {rows.map((r) => (
                        <td key={r.ukuran} className="px-2 py-2 text-center whitespace-nowrap">
                          {new Intl.NumberFormat('id-ID').format(Number(r.harga_satuan))}
                        </td>
                      ))}
                      <td className="py-2 pl-3 text-right font-semibold whitespace-nowrap">{rupiah(sub)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )
      })}
      {(items ?? []).length === 0 && <Kosong judul="Order ini belum punya item" />}
    </div>
  )
}

async function Bahan({ orderId, pemilik }: { orderId: string; pemilik: boolean }) {
  const { supabase, user } = await sesi()
  const [{ data: pakai }, { data: stok }] = await Promise.all([
    supabase.from('v_pemakaian').select('*').eq('order_id', orderId).order('tgl', { ascending: false }),
    supabase.from('v_stok').select('id, bahan, warna, label, satuan, sisa, supplier_nama').gt('sisa', 0).order('bahan').order('tgl_beli'),
  ])
  const { data: pembuat } = await supabase.from('material_usages').select('id, created_by').eq('order_id', orderId)
  const milikSaya = new Set((pembuat ?? []).filter((p) => p.created_by === user.id).map((p) => p.id))
  const total = (pakai ?? []).reduce((a, p) => a + Number(p.nilai), 0)

  return (
    <div className="flex flex-col gap-4">
      <Bagian judul="Pakai bahan dari stok">
        <FormPakaiBahan orderId={orderId} stok={(stok ?? []).map((s) => ({ ...s, sisa: Number(s.sisa) }))} />
      </Bagian>
      <Bagian judul="Bahan terpakai" aksi={pemilik ? <span className="text-sm text-muted">Nilai {rupiah(total)}</span> : undefined}>
        {(pakai ?? []).length === 0 ? (
          <p className="text-sm text-muted">Belum ada bahan yang dicatat untuk order ini.</p>
        ) : (
          <ul className="divide-y divide-line">
            {(pakai ?? []).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{[p.bahan, p.warna, p.label].filter(Boolean).join(' · ')}</p>
                  <p className="text-sm text-muted">
                    {tanggalPendek(p.tgl)} · <span className="angka">{angka(p.jumlah)}</span> {p.satuan}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pemilik && <Uang nilai={p.nilai} nada="keluar" />}
                  {(pemilik || milikSaya.has(p.id)) && <TombolHapus kecil aksi={hapusPemakaian.bind(null, orderId, p.id)} konfirmasi="Kembalikan ke stok?" />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Bagian>
    </div>
  )
}

async function Biaya({ orderId, pcs, maklun }: { orderId: string; pcs: number; maklun: number }) {
  const { supabase } = await sesi()
  const { data: biaya } = await supabase.from('order_costs').select('*').eq('order_id', orderId).order('created_at')
  return (
    <div className="flex flex-col gap-4">
      <Bagian
        judul="Biaya produksi"
        aksi={
          <Link href={`/order/${orderId}/edit`} className="text-sm font-semibold text-indigo hover:underline">
            Ubah maklun
          </Link>
        }
      >
        <ul className="divide-y divide-line">
          <li className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium">Maklun</p>
              <p className="angka text-sm text-muted">
                {rupiah(maklun)} × {angka(pcs)} pcs
              </p>
            </div>
            <Uang nilai={maklun * pcs} nada="keluar" className="font-semibold" />
          </li>
          {(biaya ?? []).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{b.nama_biaya}</p>
                <p className="angka text-sm text-muted">
                  {b.cara_hitung === 'per_pcs' ? `${rupiah(b.nominal)} × ${angka(pcs)} pcs` : 'Total sekali'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Uang nilai={b.cara_hitung === 'per_pcs' ? Number(b.nominal) * pcs : b.nominal} nada="keluar" className="font-semibold" />
                <TombolHapus kecil aksi={hapusBiaya.bind(null, orderId, b.id)} />
              </div>
            </li>
          ))}
        </ul>
      </Bagian>
      <Bagian judul="Tambah biaya lain">
        <p className="mb-3 text-sm text-muted">Opsional: sablon, bordir, label, packing, atau biaya produksi lain untuk order ini.</p>
        <FormBiaya orderId={orderId} />
      </Bagian>
    </div>
  )
}

async function Pengeluaran({ orderId }: { orderId: string }) {
  const { supabase } = await sesi()
  const { data } = await supabase.from('v_pengeluaran').select('*').eq('order_id', orderId).order('tgl', { ascending: false })
  const total = (data ?? []).reduce((a, e) => a + Number(e.nominal), 0)
  return (
    <Bagian
      judul="Pengeluaran operasional"
      aksi={
        <TombolLink href={`/pengeluaran/baru?order=${orderId}`} varian="polos" className="min-h-11 px-3 text-sm">
          <Plus size={16} aria-hidden /> Catat
        </TombolLink>
      }
    >
      {(data ?? []).length === 0 ? (
        <p className="text-sm text-muted">Bensin, ongkir, dan biaya jalan untuk order ini akan tercatat di sini.</p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {(data ?? []).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{e.kategori}</p>
                  <p className="truncate text-sm text-muted">
                    {tanggalPendek(e.tgl)}
                    {e.catatan ? ` · ${e.catatan}` : ''}
                    {e.dicatat_oleh ? ` · ${e.dicatat_oleh}` : ''}
                  </p>
                </div>
                <Uang nilai={e.nominal} nada="keluar" className="font-semibold" />
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between border-t border-line pt-3 text-sm font-semibold">
            <span>Total</span>
            <Uang nilai={total} />
          </p>
        </>
      )}
    </Bagian>
  )
}

async function Pembayaran({ orderId, sisa }: { orderId: string; sisa: number }) {
  const { supabase } = await sesi()
  const [{ data }, { data: usaha }] = await Promise.all([
    supabase.from('payments').select('*').eq('order_id', orderId).order('tgl'),
    supabase.from('pengaturan').select('bank, no_rekening, atas_nama').eq('id', 1).maybeSingle(),
  ])
  const bukti = (data ?? []).filter((p) => p.bukti).map((p) => p.bukti as string)
  const { data: url } = bukti.length ? await supabase.storage.from('nota').createSignedUrls(bukti, 3600) : { data: [] }
  const urlDari = (path: string) => url?.find((u) => u.path === path)?.signedUrl ?? undefined
  const rek = [usaha?.bank, usaha?.no_rekening].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col gap-4">
      <Bagian judul="Riwayat pembayaran">
        {(data ?? []).length === 0 ? (
          <p className="text-sm text-muted">Belum ada pembayaran. Catat DP pertama di bawah.</p>
        ) : (
          <ul className="divide-y divide-line">
            {(data ?? []).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="flex items-center gap-2 font-medium">
                    <Lencana nada="masuk">{labelDari(JENIS_BAYAR, p.jenis)}</Lencana>
                    {tanggalPendek(p.tgl)}
                  </p>
                  <p className="text-sm text-muted">
                    {labelDari(METODE_BAYAR, p.metode)}
                    {p.rekening ? ` ke ${p.rekening}` : ''}
                    {p.catatan ? ` · ${p.catatan}` : ''}
                    {p.bukti && urlDari(p.bukti) && (
                      <>
                        {' · '}
                        <a href={urlDari(p.bukti)} target="_blank" rel="noreferrer" className="font-semibold text-indigo hover:underline">
                          Lihat bukti
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Uang nilai={p.nominal} nada="masuk" tanda className="font-semibold" />
                  <TombolHapus kecil aksi={hapusPembayaran.bind(null, orderId, p.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Bagian>
      <Bagian judul="Catat pembayaran">
        <FormBayar orderId={orderId} sisa={sisa} sudahAdaBayar={(data ?? []).length > 0} rekeningDefault={rek} />
      </Bagian>
    </div>
  )
}

function Laba({ l, maklun }: { l: Record<string, number | string>; maklun: number }) {
  const baris: { label: string; nilai: number; ket?: string; kurang?: boolean; tebal?: boolean }[] = [
    { label: 'Tagihan ke customer', nilai: Number(l.tagihan), tebal: true },
    { label: 'Bahan terpakai', nilai: Number(l.biaya_bahan), kurang: true, ket: 'dari stok yang dicatat di tab Bahan' },
    { label: 'Maklun', nilai: Number(l.biaya_maklun), kurang: true, ket: `${rupiah(maklun)} × ${angka(l.total_pcs)} pcs` },
    { label: 'Biaya produksi lain', nilai: Number(l.biaya_lain), kurang: true },
    { label: 'Pengeluaran operasional', nilai: Number(l.pengeluaran), kurang: true, ket: 'bensin, ongkir, dll.' },
  ]
  const lb = Number(l.laba)
  return (
    <Bagian judul="Perhitungan laba">
      <dl className="angka">
        {baris.map((b) => (
          <div key={b.label} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5">
            <dt>
              <span className={b.tebal ? 'font-semibold' : ''}>{b.label}</span>
              {b.ket && <span className="block text-xs text-muted">{b.ket}</span>}
            </dt>
            <dd className={b.kurang ? 'text-keluar' : 'font-semibold'}>{b.kurang ? `−${rupiah(b.nilai)}` : rupiah(b.nilai)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 pt-3">
          <dt className="text-lg font-bold">Laba</dt>
          <dd className={`text-xl font-bold ${lb < 0 ? 'text-keluar' : 'text-masuk'}`}>{rupiah(lb)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted">HPP (bahan + maklun + biaya produksi lain): {rupiah(l.hpp)}</p>
    </Bagian>
  )
}
