import { rupiah, tanggalPendek } from '@/lib/format'
import { JENIS_BAYAR, LENGAN, METODE_BAYAR, labelDari } from '@/lib/konstanta'
import { SloganDokumen } from './slogan'

export type DataInvoice = {
  invoice: { nomor: string; tgl_terbit: string }
  order: {
    kode: string
    tgl_order: string
    total_pcs: number
    tagihan: number
    dibayar: number
    sisa: number
  }
  customer: {
    nama: string | null
    kota: string | null
    alamat: string | null
    no_wa: string | null
  }
  usaha: {
    nama_usaha: string
    alamat: string | null
    no_wa: string | null
    email: string | null
    bank: string | null
    no_rekening: string | null
    atas_nama: string | null
    logo_path: string | null
    catatan_invoice: string | null
    penandatangan?: string | null
    ttd_path?: string | null
  }
  items: {
    nama_barang: string
    warna: string | null
    lengan: string
    bahan: string | null
    ukuran: { ukuran: string; qty: number; harga_satuan: number }[]
  }[]
  payments: { tgl: string; nominal: number; jenis: string; metode: string }[]
}

/** Lembar invoice. Dipakai di halaman internal dan link publik; dicetak sebagai PDF lewat dialog cetak browser. */
export function LembarInvoice({ d, logoUrl, ttdUrl }: { d: DataInvoice; logoUrl?: string | null; ttdUrl?: string | null }) {
  const lunas = Number(d.order.sisa) <= 0 && Number(d.order.tagihan) > 0
  return (
    <article className="mx-auto w-full max-w-[210mm] bg-white p-5 text-[0.9375rem] text-ink ring-1 ring-line sm:p-10 print:max-w-none print:p-0 print:ring-0">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6 print:flex-nowrap">
        <div className="flex items-start gap-4">
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={`Logo ${d.usaha.nama_usaha}`} className="h-14 w-auto max-w-44 object-contain" />
          )}
          <div>
            <p className="text-xl font-bold">{d.usaha.nama_usaha}</p>
            {d.usaha.alamat && <p className="max-w-xs text-sm text-muted">{d.usaha.alamat}</p>}
            <p className="text-sm text-muted">{[d.usaha.no_wa, d.usaha.email].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <div className="sm:text-right print:text-right">
          <p className="text-2xl font-bold tracking-[-0.01em]">Invoice</p>
          <p className="angka font-semibold">{d.invoice.nomor}</p>
          <p className="text-sm text-muted">Tanggal {tanggalPendek(d.invoice.tgl_terbit)}</p>
          <p
            className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-bold ${lunas ? 'bg-masuk-soft text-masuk' : 'bg-waspada-soft text-waspada'}`}
          >
            {lunas ? 'LUNAS' : 'BELUM LUNAS'}
          </p>
        </div>
      </header>

      <section className="grid gap-4 border-b border-line py-5 sm:grid-cols-2 print:grid-cols-2">
        <div>
          <p className="text-sm text-muted">Ditagihkan kepada</p>
          <p className="font-semibold">{d.customer.nama ?? '–'}</p>
          {d.customer.alamat && <p className="text-sm">{d.customer.alamat}</p>}
          {d.customer.kota && <p className="text-sm">{d.customer.kota}</p>}
          {d.customer.no_wa && <p className="text-sm">{d.customer.no_wa}</p>}
        </div>
        <div className="sm:text-right print:text-right">
          <p className="text-sm text-muted">Order</p>
          <p className="font-semibold">{d.order.kode}</p>
          <p className="text-sm">Dipesan {tanggalPendek(d.order.tgl_order)}</p>
        </div>
      </section>

      <table className="angka mt-5 w-full text-sm">
        <thead>
          <tr className="border-b border-line-strong text-left text-xs text-muted">
            <th className="py-2 pr-2 font-semibold">Ukuran</th>
            <th className="px-2 py-2 text-right font-semibold">Jumlah</th>
            <th className="px-2 py-2 text-right font-semibold">Harga</th>
            <th className="py-2 pl-2 text-right font-semibold">Subtotal</th>
          </tr>
        </thead>
        {d.items.map((it, i) => (
          <tbody key={i} className="border-b border-line">
            <tr>
              <th colSpan={4} scope="colgroup" className="pt-3 pb-1 text-left font-normal">
                <span className="font-semibold">{it.nama_barang}</span>
                <span className="ml-2 text-xs text-muted">
                  {[it.warna, `lengan ${labelDari(LENGAN, it.lengan).toLowerCase()}`, it.bahan].filter(Boolean).join(', ')}
                </span>
              </th>
            </tr>
            {it.ukuran.map((u) => (
              <tr key={u.ukuran}>
                <td className="py-1 pr-2">{u.ukuran}</td>
                <td className="px-2 py-1 text-right">{u.qty}</td>
                <td className="px-2 py-1 text-right whitespace-nowrap">{rupiah(u.harga_satuan)}</td>
                <td className="py-1 pl-2 text-right whitespace-nowrap">{rupiah(u.qty * u.harga_satuan)}</td>
              </tr>
            ))}
            <tr>
              <td className="pb-3" colSpan={4} />
            </tr>
          </tbody>
        ))}
      </table>

      <div className="break-inside-avoid">
        <section className="mt-5 flex flex-col gap-6 sm:flex-row sm:justify-between print:flex-row print:justify-between">
          <div className="text-sm sm:max-w-[45%] print:max-w-[45%]">
            {d.usaha.no_rekening && (
              <>
                <p className="text-muted">Pembayaran transfer ke</p>
                <p className="font-semibold">
                  {d.usaha.bank} {d.usaha.no_rekening}
                </p>
                {d.usaha.atas_nama && <p>a.n. {d.usaha.atas_nama}</p>}
              </>
            )}
            {d.usaha.catatan_invoice && <p className="mt-3 text-muted">{d.usaha.catatan_invoice}</p>}
          </div>
          <dl className="angka w-full text-sm sm:w-72 print:w-72">
            <div className="flex justify-between py-1">
              <dt className="text-muted">Total ({d.order.total_pcs} pcs)</dt>
              <dd className="font-semibold">{rupiah(d.order.tagihan)}</dd>
            </div>
            {d.payments.map((p, i) => (
              <div key={i} className="flex justify-between py-1">
                <dt className="text-muted">
                  {labelDari(JENIS_BAYAR, p.jenis)} {tanggalPendek(p.tgl)} ({labelDari(METODE_BAYAR, p.metode)})
                </dt>
                <dd>−{rupiah(p.nominal)}</dd>
              </div>
            ))}
            <div className="mt-1 flex justify-between border-t border-line-strong pt-2 text-base">
              <dt className="font-bold">Sisa tagihan</dt>
              <dd className="font-bold">{rupiah(Math.max(0, Number(d.order.sisa)))}</dd>
            </div>
          </dl>
        </section>

        {(d.usaha.penandatangan || ttdUrl) && (
          <section className="mt-10 flex justify-end break-inside-avoid">
            <div className="w-56 text-center text-sm">
              <p>Hormat kami,</p>
              <div className="flex h-28 items-center justify-center">
                {ttdUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ttdUrl} alt={`Tanda tangan ${d.usaha.penandatangan ?? ''}`} className="max-h-28 w-auto object-contain" />
                )}
              </div>
              <p className="border-t border-ink pt-1 font-semibold">{d.usaha.penandatangan ?? d.usaha.nama_usaha}</p>
              <p className="text-muted">{d.usaha.nama_usaha}</p>
            </div>
          </section>
        )}
        <SloganDokumen logoUrl={logoUrl} className="mt-10" />
      </div>
    </article>
  )
}
