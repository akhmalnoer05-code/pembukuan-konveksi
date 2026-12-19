import Link from 'next/link'
import { wajibPemilik } from '@/lib/auth'
import { bulanIni, hariIni, rentangBulan, rupiah, tanggal, tanggalPendek, umurHari } from '@/lib/format'
import { UKURAN_STANDAR } from '@/lib/konstanta'
import { Bagian, Judul, Kosong, Ringkas, StatusOrder, Tab, Uang } from '@/components/ui'
import { TombolEkspor } from './ekspor'

export const metadata = { title: 'Laporan' }

const TAB = [
  { kunci: 'laba', label: 'Laba per order' },
  { kunci: 'kas', label: 'Arus kas' },
  { kunci: 'kategori', label: 'Pengeluaran per kategori' },
  { kunci: 'piutang', label: 'Piutang' },
  { kunci: 'hutang', label: 'Hutang supplier' },
  { kunci: 'produksi', label: 'Rekap produksi' },
]

type SP = { tab?: string; dari?: string; sampai?: string }

const tglValid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null)

/** Hari berikutnya (batas atas eksklusif). */
function besok(iso: string) {
  const d = new Date(Date.parse(iso) + 864e5)
  return d.toISOString().slice(0, 10)
}

export default async function Laporan({ searchParams }: { searchParams: Promise<SP> }) {
  await wajibPemilik()
  const sp = await searchParams
  const tab = TAB.some((t) => t.kunci === sp.tab) ? sp.tab! : 'laba'
  const def = rentangBulan(bulanIni())
  const dari = tglValid(sp.dari) ?? def.dari
  const sampai = tglValid(sp.sampai) ?? hariIni()
  const q = `dari=${dari}&sampai=${sampai}`
  const pakaiPeriode = !['piutang', 'hutang'].includes(tab)

  return (
    <>
      <Judul judul="Laporan" sub="Hanya terlihat oleh pemilik. Semua tabel bisa diunduh sebagai Excel." />
      <Tab aktif={tab} items={TAB.map((t) => ({ ...t, href: `/laporan?tab=${t.kunci}&${q}` }))} />
      {pakaiPeriode && (
        <form className="mb-5 flex flex-wrap items-end gap-3" aria-label="Periode laporan">
          <input type="hidden" name="tab" value={tab} />
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Dari
            <input type="date" name="dari" defaultValue={dari} className="field-input w-auto" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Sampai
            <input type="date" name="sampai" defaultValue={sampai} className="field-input w-auto" />
          </label>
          <button className="min-h-11 rounded-[10px] border border-line-strong bg-surface px-4 text-[0.9375rem] font-semibold hover:bg-ground">Terapkan</button>
        </form>
      )}
      {tab === 'laba' && <LabaPerOrder dari={dari} sampai={sampai} />}
      {tab === 'kas' && <ArusKas dari={dari} sampai={sampai} />}
      {tab === 'kategori' && <PerKategori dari={dari} sampai={sampai} />}
      {tab === 'piutang' && <Piutang />}
      {tab === 'hutang' && <Hutang />}
      {tab === 'produksi' && <Produksi dari={dari} sampai={sampai} />}
    </>
  )
}

async function LabaPerOrder({ dari, sampai }: { dari: string; sampai: string }) {
  const { supabase } = await wajibPemilik()
  const { data } = await supabase
    .from('v_order_laba')
    .select('*')
    .gte('tgl_order', dari)
    .lt('tgl_order', besok(sampai))
    .neq('status', 'batal')
    .order('tgl_order', { ascending: false })
  const rows = data ?? []
  const sum = (k: string) => rows.reduce((a, r) => a + Number((r as Record<string, unknown>)[k] ?? 0), 0)
  const tagihan = sum('tagihan')
  const laba = sum('laba')
  if (rows.length === 0) return <Kosong judul="Tidak ada order di periode ini" isi="Laba dihitung dari order berdasarkan tanggal order." />
  return (
    <div className="flex flex-col gap-4">
      <Ringkas
        items={[
          { label: 'Order', nilai: rows.length },
          { label: 'Total tagihan', nilai: <Uang nilai={tagihan} /> },
          { label: 'Total HPP + operasional', nilai: <Uang nilai={sum('hpp') + sum('pengeluaran')} nada="keluar" /> },
          { label: 'Total laba', nilai: <Uang nilai={laba} nada="otomatis" />, ket: tagihan ? `margin ${Math.round((laba / tagihan) * 100)}%` : undefined },
        ]}
      />
      <Bagian
        judul="Rincian per order"
        aksi={
          <TombolEkspor
            namaFile={`laba-per-order_${dari}_${sampai}`}
            judul={`Laba per order ${tanggal(dari)} – ${tanggal(sampai)}`}
            kolom={['Order', 'Tanggal', 'Customer', 'Pcs', 'Tagihan', 'HPP', 'Dasar HPP', 'Biaya lain', 'Operasional', 'Laba', 'Sisa/rusak/reject (pcs)']}
            baris={rows.map((r) => [
              r.kode,
              tanggal(r.tgl_order),
              r.customer_nama,
              Number(r.total_pcs),
              Number(r.tagihan),
              Number(r.hpp) - Number(r.biaya_lain),
              r.pakai_hpp ? 'HPP per pcs' : 'Bahan + maklun',
              Number(r.biaya_lain),
              Number(r.pengeluaran),
              Number(r.laba),
              Number(r.pcs_reject ?? 0),
            ])}
          />
        }
      >
        <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
          <table className="angka w-full min-w-[46rem] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-semibold">Order</th>
                <th className="px-3 py-2 text-right font-semibold">Tagihan</th>
                <th className="px-3 py-2 text-right font-semibold">HPP</th>
                <th className="px-3 py-2 text-right font-semibold">Biaya lain</th>
                <th className="px-3 py-2 text-right font-semibold">Operasional</th>
                <th className="px-3 py-2 text-right font-semibold">Reject</th>
                <th className="py-2 pl-3 text-right font-semibold">Laba</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3">
                    <Link href={`/order/${r.id}?tab=laba`} className="font-semibold hover:underline">
                      {r.kode}
                    </Link>
                    <span className="block text-xs text-muted">
                      {tanggalPendek(r.tgl_order)} · {r.total_pcs} pcs
                    </span>
                  </td>
                  <td className="px-3 text-right">{rupiah(r.tagihan)}</td>
                  <td className="px-3 text-right text-muted">
                    {rupiah(Number(r.hpp) - Number(r.biaya_lain))}
                    <span className="block text-xs text-faint">{r.pakai_hpp ? 'HPP per pcs' : 'bahan + maklun'}</span>
                  </td>
                  <td className="px-3 text-right text-muted">{rupiah(r.biaya_lain)}</td>
                  <td className="px-3 text-right text-muted">{rupiah(r.pengeluaran)}</td>
                  <td className="px-3 text-right text-muted">{Number(r.pcs_reject) > 0 ? `${r.pcs_reject} pcs` : '–'}</td>
                  <td className="pl-3 text-right font-semibold">
                    <Uang nilai={r.laba} nada="otomatis" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bagian>
    </div>
  )
}

async function ArusKas({ dari, sampai }: { dari: string; sampai: string }) {
  const { supabase } = await wajibPemilik()
  const akhir = besok(sampai)
  const [bayar, beli, ops, modal] = await Promise.all([
    supabase.from('payments').select('tgl, nominal').gte('tgl', dari).lt('tgl', akhir),
    supabase.from('v_pembelian').select('tgl, total').gte('tgl', dari).lt('tgl', akhir),
    supabase.from('expenses').select('tgl, nominal').gte('tgl', dari).lt('tgl', akhir),
    supabase.from('modal_usaha').select('tgl, nominal').gte('tgl', dari).lt('tgl', akhir),
  ])
  const hari = (Date.parse(akhir) - Date.parse(dari)) / 864e5
  const perBulan = hari > 62
  const kunci = (t: string) => (perBulan ? t.slice(0, 7) : t.slice(0, 10))
  const m = new Map<string, { masuk: number; bahan: number; ops: number; modal: number }>()
  const ambil = (k: string) => m.get(k) ?? m.set(k, { masuk: 0, bahan: 0, ops: 0, modal: 0 }).get(k)!
  for (const r of bayar.data ?? []) ambil(kunci(r.tgl)).masuk += Number(r.nominal)
  for (const r of beli.data ?? []) ambil(kunci(r.tgl)).bahan += Number(r.total)
  for (const r of ops.data ?? []) ambil(kunci(r.tgl)).ops += Number(r.nominal)
  for (const r of modal.data ?? []) ambil(kunci(r.tgl)).modal += Number(r.nominal)
  const rows = [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
  let saldo = 0
  const baris = rows.map(([k, v]) => {
    saldo += v.masuk - v.bahan - v.ops - v.modal
    return { k, ...v, saldo }
  })
  const masuk = baris.reduce((a, r) => a + r.masuk, 0)
  const keluar = baris.reduce((a, r) => a + r.bahan + r.ops + r.modal, 0)
  const totalModal = baris.reduce((a, r) => a + r.modal, 0)
  const label = (k: string) => (perBulan ? new Date(`${k}-01`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : tanggalPendek(k))

  if (baris.length === 0) return <Kosong judul="Belum ada uang masuk atau keluar di periode ini" />
  return (
    <div className="flex flex-col gap-4">
      <Ringkas
        items={[
          { label: 'Uang masuk', nilai: <Uang nilai={masuk} nada="masuk" /> },
          { label: 'Uang keluar', nilai: <Uang nilai={keluar} nada="keluar" />, ket: totalModal ? <>termasuk modal usaha {rupiah(totalModal)}</> : undefined },
          { label: 'Selisih', nilai: <Uang nilai={masuk - keluar} nada="otomatis" /> },
        ]}
      />
      <Bagian
        judul={perBulan ? 'Per bulan' : 'Per hari'}
        aksi={
          <TombolEkspor
            namaFile={`arus-kas_${dari}_${sampai}`}
            judul={`Arus kas ${tanggal(dari)} – ${tanggal(sampai)}`}
            kolom={[perBulan ? 'Bulan' : 'Tanggal', 'Uang masuk', 'Beli bahan', 'Operasional', 'Modal usaha', 'Saldo berjalan']}
            baris={baris.map((r) => [label(r.k), r.masuk, r.bahan, r.ops, r.modal, r.saldo])}
          />
        }
      >
        <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
          <table className="angka w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-semibold">{perBulan ? 'Bulan' : 'Tanggal'}</th>
                <th className="px-3 py-2 text-right font-semibold">Masuk</th>
                <th className="px-3 py-2 text-right font-semibold">Beli bahan</th>
                <th className="px-3 py-2 text-right font-semibold">Operasional</th>
                <th className="px-3 py-2 text-right font-semibold">Modal usaha</th>
                <th className="py-2 pl-3 text-right font-semibold">Saldo berjalan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {baris.map((r) => (
                <tr key={r.k}>
                  <td className="py-2.5 pr-3">{label(r.k)}</td>
                  <td className="px-3 text-right">{r.masuk ? <Uang nilai={r.masuk} nada="masuk" /> : '–'}</td>
                  <td className="px-3 text-right">{r.bahan ? <Uang nilai={r.bahan} nada="keluar" /> : '–'}</td>
                  <td className="px-3 text-right">{r.ops ? <Uang nilai={r.ops} nada="keluar" /> : '–'}</td>
                  <td className="px-3 text-right">{r.modal ? <Uang nilai={r.modal} nada="keluar" /> : '–'}</td>
                  <td className="pl-3 text-right font-semibold">{rupiah(r.saldo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">Maklun dan biaya produksi lain tidak masuk arus kas karena dihitung per order, bukan dicatat saat dibayar.</p>
      </Bagian>
    </div>
  )
}

async function PerKategori({ dari, sampai }: { dari: string; sampai: string }) {
  const { supabase } = await wajibPemilik()
  const { data } = await supabase.from('v_pengeluaran').select('kategori, nominal').gte('tgl', dari).lt('tgl', besok(sampai))
  const m = new Map<string, { total: number; n: number }>()
  for (const r of data ?? []) {
    const g = m.get(r.kategori) ?? { total: 0, n: 0 }
    g.total += Number(r.nominal)
    g.n += 1
    m.set(r.kategori, g)
  }
  const rows = [...m.entries()].sort((a, b) => b[1].total - a[1].total)
  const total = rows.reduce((a, [, v]) => a + v.total, 0)
  const maks = rows[0]?.[1].total ?? 1
  if (rows.length === 0) return <Kosong judul="Belum ada pengeluaran di periode ini" />
  return (
    <Bagian
      judul={`Total ${rupiah(total)}`}
      aksi={
        <TombolEkspor
          namaFile={`pengeluaran-per-kategori_${dari}_${sampai}`}
          judul={`Pengeluaran per kategori ${tanggal(dari)} – ${tanggal(sampai)}`}
          kolom={['Kategori', 'Jumlah catatan', 'Total', 'Porsi (%)']}
          baris={rows.map(([k, v]) => [k, v.n, v.total, Math.round((v.total / total) * 100)])}
        />
      }
    >
      <ul className="flex flex-col gap-3">
        {rows.map(([k, v]) => (
          <li key={k}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">
                {k} <span className="text-muted">({v.n}×)</span>
              </span>
              <span className="angka">
                <span className="font-semibold">{rupiah(v.total)}</span> <span className="text-muted">{Math.round((v.total / total) * 100)}%</span>
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-panel" aria-hidden>
              <div className="h-full rounded-full bg-keluar/80" style={{ width: `${(v.total / maks) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Bagian>
  )
}

async function Piutang() {
  const { supabase } = await wajibPemilik()
  const { data } = await supabase.from('v_order_ringkas').select('*').gt('sisa', 0).neq('status', 'batal').order('tgl_order')
  const rows = data ?? []
  const total = rows.reduce((a, r) => a + Number(r.sisa), 0)
  if (rows.length === 0) return <Kosong judul="Semua order sudah lunas" />
  return (
    <Bagian
      judul={`Belum dibayar ${rupiah(total)}`}
      aksi={
        <TombolEkspor
          namaFile={`piutang_${hariIni()}`}
          judul={`Piutang per ${tanggal(hariIni())}`}
          kolom={['Order', 'Customer', 'Tanggal order', 'Umur (hari)', 'Tagihan', 'Dibayar', 'Sisa']}
          baris={rows.map((r) => [r.kode, r.customer_nama, tanggal(r.tgl_order), umurHari(r.tgl_order), Number(r.tagihan), Number(r.dibayar), Number(r.sisa)])}
        />
      }
    >
      <ul className="divide-y divide-line">
        {rows.map((r) => {
          const umur = umurHari(r.tgl_order)
          return (
            <li key={r.id}>
              <Link href={`/order/${r.id}?tab=pembayaran`} className="-mx-2 flex items-center justify-between gap-3 rounded-[10px] px-2 py-3 hover:bg-ground">
                <div>
                  <p className="flex items-center gap-2 font-semibold">
                    {r.kode} <StatusOrder status={r.status} />
                  </p>
                  <p className="text-sm text-muted">
                    {r.customer_nama ?? '–'} · {umur} hari · dibayar {rupiah(r.dibayar)} dari {rupiah(r.tagihan)}
                  </p>
                </div>
                <Uang nilai={r.sisa} className={`font-bold ${umur > 30 ? 'text-keluar' : 'text-waspada'}`} />
              </Link>
            </li>
          )
        })}
      </ul>
    </Bagian>
  )
}

async function Hutang() {
  const { supabase } = await wajibPemilik()
  const { data } = await supabase.from('v_pembelian').select('*').eq('status_bayar', 'belum_lunas').order('tgl')
  const rows = data ?? []
  const total = rows.reduce((a, r) => a + Number(r.total), 0)
  if (rows.length === 0) return <Kosong judul="Tidak ada hutang ke supplier" isi="Semua nota pembelian berstatus lunas." />
  return (
    <Bagian
      judul={`Belum dibayar ke supplier ${rupiah(total)}`}
      aksi={
        <TombolEkspor
          namaFile={`hutang-supplier_${hariIni()}`}
          judul={`Hutang supplier per ${tanggal(hariIni())}`}
          kolom={['Supplier', 'Tanggal', 'No. nota', 'Isi', 'Total']}
          baris={rows.map((r) => [r.supplier_nama, tanggal(r.tgl), r.no_nota, r.ringkasan, Number(r.total)])}
        />
      }
    >
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/barang-masuk/${r.id}`} className="-mx-2 flex items-center justify-between gap-3 rounded-[10px] px-2 py-3 hover:bg-ground">
              <div className="min-w-0">
                <p className="font-semibold">{r.supplier_nama ?? 'Tanpa supplier'}</p>
                <p className="truncate text-sm text-muted">
                  {tanggalPendek(r.tgl)} · {r.ringkasan}
                </p>
              </div>
              <Uang nilai={r.total} nada="keluar" className="font-bold" />
            </Link>
          </li>
        ))}
      </ul>
    </Bagian>
  )
}

async function Produksi({ dari, sampai }: { dari: string; sampai: string }) {
  const { supabase } = await wajibPemilik()
  const { data } = await supabase.from('v_produksi').select('*').gte('tgl_order', dari).lt('tgl_order', besok(sampai)).neq('status', 'batal')
  const rows = data ?? []
  if (rows.length === 0) return <Kosong judul="Tidak ada produksi di periode ini" />
  const ukuranSet = new Set<string>(UKURAN_STANDAR)
  rows.forEach((r) => ukuranSet.add(r.ukuran))
  const ukuran = [...ukuranSet].filter((u) => rows.some((r) => r.ukuran === u))
  const m = new Map<string, { nama: string; warna: string; per: Record<string, number>; total: number }>()
  for (const r of rows) {
    const k = `${r.nama_barang}|${r.warna ?? ''}`
    const g = m.get(k) ?? { nama: r.nama_barang, warna: r.warna ?? '–', per: {} as Record<string, number>, total: 0 }
    g.per[r.ukuran] = (g.per[r.ukuran] ?? 0) + Number(r.qty)
    g.total += Number(r.qty)
    m.set(k, g)
  }
  const grup = [...m.values()].sort((a, b) => b.total - a.total)
  const totalPer = Object.fromEntries(ukuran.map((u) => [u, grup.reduce((a, g) => a + (g.per[u] ?? 0), 0)]))
  const total = grup.reduce((a, g) => a + g.total, 0)
  return (
    <Bagian
      judul={`${new Intl.NumberFormat('id-ID').format(total)} pcs`}
      aksi={
        <TombolEkspor
          namaFile={`rekap-produksi_${dari}_${sampai}`}
          judul={`Rekap produksi ${tanggal(dari)} – ${tanggal(sampai)}`}
          kolom={['Desain', 'Warna', ...ukuran, 'Total']}
          baris={grup.map((g) => [g.nama, g.warna, ...ukuran.map((u) => g.per[u] ?? 0), g.total])}
        />
      }
    >
      <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
        <table className="angka w-full min-w-max text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2 pr-3 font-semibold">Desain</th>
              {ukuran.map((u) => (
                <th key={u} className="px-1 py-2 text-center">
                  <span className="label-ukuran">{u}</span>
                </th>
              ))}
              <th className="py-2 pl-3 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {grup.map((g) => (
              <tr key={`${g.nama}${g.warna}`}>
                <td className="py-2.5 pr-3">
                  <span className="font-semibold">{g.nama}</span> <span className="text-muted">{g.warna}</span>
                </td>
                {ukuran.map((u) => (
                  <td key={u} className={`px-1 text-center ${g.per[u] ? '' : 'text-faint'}`}>
                    {g.per[u] ?? 0}
                  </td>
                ))}
                <td className="pl-3 text-right font-semibold">{g.total}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-line-strong font-semibold">
              <td className="py-2.5 pr-3">Total</td>
              {ukuran.map((u) => (
                <td key={u} className="px-1 text-center">
                  {totalPer[u]}
                </td>
              ))}
              <td className="pl-3 text-right">{total}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Bagian>
  )
}
