import Link from 'next/link'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { sesi } from '@/lib/auth'
import { bulanIni, geserBulan, namaBulan, rentangBulan, tanggalPendek } from '@/lib/format'
import { Bagian, Judul, Kosong, Ringkas, StatusOrder, TombolLink, Uang } from '@/components/ui'

export const metadata = { title: 'Beranda' }

const AKTIF = ['draft', 'produksi', 'siap_kirim', 'dikirim']
const ringkas = (n: number) => 'Rp' + new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export default async function Beranda({ searchParams }: { searchParams: Promise<{ bulan?: string; khusus?: string }> }) {
  const sp = await searchParams
  const bulan = /^\d{4}-\d{2}$/.test(sp.bulan ?? '') ? sp.bulan! : bulanIni()
  const { dari, sampai } = rentangBulan(bulan)
  const { supabase, pemilik, profil } = await sesi()

  const [aktif, pengeluaranTerakhir] = await Promise.all([
    supabase.from('v_order_ringkas').select('id, kode, status, customer_nama, total_pcs, tagihan, sisa, target_selesai').in('status', AKTIF).order('tgl_order', { ascending: false }).limit(8),
    supabase.from('v_pengeluaran').select('id, tgl, kategori, order_kode, nominal, catatan').order('tgl', { ascending: false }).order('created_at', { ascending: false }).limit(5),
  ])

  let angka: { masuk: number; keluar: number; bahan: number; ops: number; laba: number; jmlOrder: number; piutang: number; jmlPiutang: number } | null = null
  if (pemilik) {
    const [bayar, beli, ops, laba, piutang] = await Promise.all([
      supabase.from('payments').select('nominal').gte('tgl', dari).lt('tgl', sampai),
      supabase.from('v_pembelian').select('total').gte('tgl', dari).lt('tgl', sampai),
      supabase.from('expenses').select('nominal').gte('tgl', dari).lt('tgl', sampai),
      supabase.from('v_order_laba').select('laba').gte('tgl_order', dari).lt('tgl_order', sampai).neq('status', 'batal'),
      supabase.from('v_order_ringkas').select('sisa').gt('sisa', 0).neq('status', 'batal'),
    ])
    const jml = (rows: { [k: string]: unknown }[] | null, k: string) => (rows ?? []).reduce((a, r) => a + Number(r[k] ?? 0), 0)
    const bahan = jml(beli.data, 'total')
    const o = jml(ops.data, 'nominal')
    angka = {
      masuk: jml(bayar.data, 'nominal'),
      bahan,
      ops: o,
      keluar: bahan + o,
      laba: jml(laba.data, 'laba'),
      jmlOrder: laba.data?.length ?? 0,
      piutang: jml(piutang.data, 'sisa'),
      jmlPiutang: piutang.data?.length ?? 0,
    }
  }

  const daftarAktif = aktif.data ?? []
  const daftarOps = pengeluaranTerakhir.data ?? []

  return (
    <>
      {sp.khusus === 'pemilik' && (
        <p role="status" className="mb-4 rounded-[10px] bg-waspada-soft px-3 py-2.5 text-sm font-medium text-waspada">
          Halaman itu hanya untuk pemilik.
        </p>
      )}
      <Judul
        judul={`Halo, ${profil.nama.split(' ')[0] || 'kamu'}`}
        sub={pemilik ? `Ringkasan ${namaBulan(bulan)}` : 'Order yang sedang berjalan dan pengeluaran terakhir.'}
        aksi={
          pemilik ? (
            <div className="flex items-center gap-1">
              <Link href={`/?bulan=${geserBulan(bulan, -1)}`} className="flex size-11 items-center justify-center rounded-[10px] border border-line-strong bg-surface hover:bg-ground" aria-label="Bulan sebelumnya">
                <ChevronLeft size={18} aria-hidden />
              </Link>
              <span className="min-w-32 text-center text-sm font-semibold">{namaBulan(bulan)}</span>
              <Link href={`/?bulan=${geserBulan(bulan, 1)}`} className="flex size-11 items-center justify-center rounded-[10px] border border-line-strong bg-surface hover:bg-ground" aria-label="Bulan berikutnya">
                <ChevronRight size={18} aria-hidden />
              </Link>
            </div>
          ) : undefined
        }
      />

      {angka && (
        <div className="mb-6">
          <Ringkas
            items={[
              { label: 'Uang masuk', nilai: <Uang nilai={angka.masuk} nada="masuk" />, ket: 'pembayaran customer' },
              { label: 'Uang keluar', nilai: <Uang nilai={angka.keluar} nada="keluar" />, ket: `bahan ${ringkas(angka.bahan)}, operasional ${ringkas(angka.ops)}` },
              { label: 'Laba order', nilai: <Uang nilai={angka.laba} nada="otomatis" />, ket: `${angka.jmlOrder} order bulan ini` },
              { label: 'Belum dibayar', nilai: <Uang nilai={angka.piutang} />, ket: `${angka.jmlPiutang} order, semua periode` },
            ]}
          />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Bagian
          judul="Order berjalan"
          aksi={
            pemilik ? (
              <TombolLink href="/order/baru" varian="polos" className="min-h-11 px-3 text-sm">
                <Plus size={16} aria-hidden /> Order baru
              </TombolLink>
            ) : undefined
          }
        >
          {daftarAktif.length === 0 ? (
            <Kosong
              judul="Belum ada order berjalan"
              isi="Order baru muncul di sini sampai statusnya Selesai."
              aksi={pemilik ? <TombolLink href="/order/baru">Buat order</TombolLink> : undefined}
            />
          ) : (
            <ul className="-mx-2 divide-y divide-line">
              {daftarAktif.map((o) => (
                <li key={o.id}>
                  <Link href={`/order/${o.id}`} className="flex items-center gap-3 rounded-[10px] px-2 py-3 hover:bg-ground">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {o.kode} <StatusOrder status={o.status} />
                      </p>
                      <p className="truncate text-sm text-muted">
                        {o.customer_nama ?? 'Tanpa customer'} · <span className="angka">{o.total_pcs}</span> pcs
                        {o.target_selesai && <> · target {tanggalPendek(o.target_selesai)}</>}
                      </p>
                    </div>
                    {pemilik && (
                      <div className="text-right">
                        <p className="text-sm font-semibold">
                          <Uang nilai={o.tagihan} />
                        </p>
                        <p className="text-xs text-muted">{Number(o.sisa) > 0 ? <>sisa <Uang nilai={o.sisa} /></> : 'lunas'}</p>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Bagian>

        <Bagian
          judul="Pengeluaran terakhir"
          aksi={
            <Link href="/pengeluaran" className="text-sm font-semibold text-indigo hover:underline">
              Lihat semua
            </Link>
          }
        >
          {daftarOps.length === 0 ? (
            <Kosong judul="Belum ada pengeluaran" isi="Catat bensin, ongkir, dan biaya lain langsung setelah dibayar." aksi={<TombolLink href="/pengeluaran/baru">Catat pengeluaran</TombolLink>} />
          ) : (
            <ul className="divide-y divide-line">
              {daftarOps.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{e.kategori}</p>
                    <p className="truncate text-sm text-muted">
                      {tanggalPendek(e.tgl)} · {e.order_kode}
                      {e.catatan ? ` · ${e.catatan}` : ''}
                    </p>
                  </div>
                  <Uang nilai={e.nominal} nada="keluar" className="font-semibold" />
                </li>
              ))}
            </ul>
          )}
        </Bagian>
      </div>
    </>
  )
}
