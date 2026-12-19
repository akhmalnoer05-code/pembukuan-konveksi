import { rupiah, tanggalPendek } from '@/lib/format'
import { tanggalPanjang, terbilang } from '@/lib/terbilang'
import type { DataInvoice } from './invoice'
import { SloganDokumen } from './slogan'
import { MerekUsaha } from './merek'
import { gabungTemplate, isiTemplate, pecahPoin } from '@/lib/template-dokumen'

export type OpsiSurat = {
  tglSurat: string
  tempat: string
  jatuhTempo: string
  rincian: boolean
  catatan: string
  barisBayar: number
}

const Kosong = ({ lebar = 'w-56' }: { lebar?: string }) => (
  <span className={`inline-block ${lebar} max-w-full border-b border-dotted border-ink/60 align-bottom`}>&nbsp;</span>
)

/** Tabel rencana pembayaran yang diisi tangan oleh customer; baris totalnya mengikuti sisa pembayaran order. */
function JadwalBayar({ baris, sisa }: { baris: number; sisa: number }) {
  const n = Math.min(12, Math.max(1, Math.round(baris) || 3))
  return (
    <table className="angka mt-2 mb-1 w-full border-collapse text-sm print:mt-0.5 print:mb-0 print:text-[10pt] print:leading-tight">
      <thead>
        <tr className="border-y border-ink/70 text-left">
          <th className="w-10 py-1 pr-2 font-semibold">No.</th>
          <th className="px-2 py-1 font-semibold">Tanggal bayar</th>
          <th className="px-2 py-1 font-semibold">Jumlah (Rp)</th>
          <th className="w-32 py-1 pl-2 font-semibold">Paraf</th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: n }, (_, i) => (
          <tr key={i} className="border-b border-ink/30">
            <td className="py-2.5 pr-2 print:py-[0.2rem]">{i + 1}.</td>
            <td className="px-2" />
            <td className="px-2" />
            <td className="pl-2" />
          </tr>
        ))}
        <tr className="border-y-2 border-ink/70 font-bold">
          <td colSpan={2} className="py-1.5 pr-2 print:py-0.5">
            Total yang harus dibayar
          </td>
          <td className="px-2 py-1.5 whitespace-nowrap print:py-0.5">{rupiah(sisa)}</td>
          <td />
        </tr>
      </tbody>
    </table>
  )
}

/** Faktur & kesepakatan pembayaran: ditandatangani pemilik usaha (kiri) dan customer di atas meterai (kanan). */
export function LembarSurat({ d, logoUrl, ttdUrl, o }: { d: DataInvoice; logoUrl?: string | null; ttdUrl?: string | null; o: OpsiSurat }) {
  const total = Number(d.order.tagihan)
  const dibayar = Number(d.order.dibayar)
  const sisa = Math.max(0, Number(d.order.sisa))
  const nomor = d.invoice.nomor.replace(/^INV/, 'FKT')
  const penjual = d.usaha.penandatangan || d.usaha.atas_nama || d.usaha.nama_usaha
  const barang = d.items.map((it) => {
    const pcs = it.ukuran.reduce((a, u) => a + Number(u.qty), 0)
    const nilai = it.ukuran.reduce((a, u) => a + Number(u.qty) * Number(u.harga_satuan), 0)
    return {
      nama: it.nama_barang,
      ket: [it.warna, it.bahan].filter(Boolean).join(', '),
      pcs,
      nilai,
    }
  })
  const t = gabungTemplate(d.usaha.template)
  const poin = pecahPoin(t.faktur_poin)
  const isian: Record<string, React.ReactNode> = {
    kode_order: d.order.kode,
    no_invoice: d.invoice.nomor,
    tgl_order: tanggalPanjang(d.order.tgl_order),
    pcs: <span className="angka">{d.order.total_pcs}</span>,
    total: <span className="angka">{rupiah(total)}</span>,
    total_terbilang: `${terbilang(total)} rupiah`,
    dibayar: <span className="angka">{rupiah(dibayar)}</span>,
    rincian_bayar: d.payments.length ? ` (${d.payments.map((p) => `${tanggalPendek(p.tgl)} ${rupiah(p.nominal)}`).join('; ')})` : '',
    sisa: <span className="angka">{rupiah(sisa)}</span>,
    sisa_terbilang: `${terbilang(sisa)} rupiah`,
    batas_pelunasan: o.jatuhTempo ? <strong>{tanggalPanjang(o.jatuhTempo)}</strong> : <Kosong lebar="w-48" />,
    rekening: d.usaha.no_rekening
      ? ` melalui transfer ke rekening ${[d.usaha.bank, d.usaha.no_rekening].filter(Boolean).join(' ')}${d.usaha.atas_nama ? ` a.n. ${d.usaha.atas_nama}` : ''}`
      : '',
    nama_usaha: d.usaha.nama_usaha,
    nama_customer: d.customer.nama ?? '',
  }
  const baris = (label: string, isi: React.ReactNode) => (
    <div className="grid grid-cols-[6.5rem_0.75rem_1fr] py-0.5 print:py-0">
      <span>{label}</span>
      <span>:</span>
      <span className="min-w-0 break-words">{isi}</span>
    </div>
  )

  return (
    <article className="w-full bg-white p-12 text-[0.9375rem] leading-relaxed text-ink ring-1 ring-line print:p-0 print:text-[10.5pt] print:leading-[1.35] print:ring-0">
      <header className="flex items-end justify-between gap-6 border-b-2 border-ink pb-3 print:pb-1.5">
        <MerekUsaha logoUrl={logoUrl} nama={d.usaha.nama_usaha} />
        <div className="max-w-[60%] text-right text-xs leading-snug text-muted">
          {d.usaha.alamat && <p>{d.usaha.alamat}</p>}
          <p>{[d.usaha.no_wa, d.usaha.email].filter(Boolean).join(' · ')}</p>
        </div>
      </header>

      <div className="mt-6 text-center print:mt-2">
        <h1 className="text-lg font-bold tracking-[0.02em] underline underline-offset-4">{t.faktur_judul}</h1>
        <p className="text-sm">Nomor: {nomor}</p>
      </div>

      <p className="mt-6 print:mt-2">Yang bertanda tangan di bawah ini:</p>

      <div className="mt-2 grid grid-cols-2 gap-6 print:mt-1">
        <div>
          {baris(
            'Nama',
            <>
              <span className="font-semibold">{penjual}</span>
              {penjual !== d.usaha.nama_usaha && <> ({d.usaha.nama_usaha})</>}
            </>,
          )}
          {baris('No. telepon', d.usaha.no_wa || <Kosong />)}
          <p className="mt-1 print:mt-0">
            selanjutnya disebut <span className="font-semibold">Pihak Pertama</span>.
          </p>
        </div>
        <div>
          {baris('Nama', <span className="font-semibold">{d.customer.nama || <Kosong />}</span>)}
          {baris('No. KTP / NIK', <Kosong lebar="w-full" />)}
          {baris('Alamat', [d.customer.alamat, d.customer.kota].filter(Boolean).join(', ') || <Kosong lebar="w-full" />)}
          {baris('No. telepon', d.customer.no_wa || <Kosong lebar="w-full" />)}
          <p className="mt-1 print:mt-0">
            selanjutnya disebut <span className="font-semibold">Pihak Kedua</span>.
          </p>
        </div>
      </div>

      <p className="mt-5 print:mt-2">{isiTemplate(t.faktur_pembuka, isian)}</p>

      <ol className="mt-2 list-decimal space-y-2 pl-9 print:mt-1 print:space-y-0.5">
        {poin.map((teks, i) => (
          <li key={i}>
            {isiTemplate(teks.replace('{jadwal_bayar}', '').trimEnd(), isian)}
            {teks.includes('{jadwal_bayar}') && <JadwalBayar baris={o.barisBayar} sisa={sisa} />}
            {i === 0 && (
              <>
                {o.rincian && barang.length > 0 && (
                  <table className="angka mt-2 mb-1 w-full border-collapse text-sm print:mt-0.5 print:mb-0 print:text-[10pt] print:leading-tight">
                    <thead>
                      <tr className="border-y border-ink/70 text-left">
                        <th className="py-1 pr-2 font-semibold">Barang</th>
                        <th className="px-2 py-1 text-right font-semibold">Jumlah</th>
                        <th className="py-1 pl-2 text-right font-semibold">Nilai</th>
                      </tr>
                    </thead>
                    <tbody>
                      {barang.map((b, i) => (
                        <tr key={i} className="border-b border-line print:leading-tight [&>td]:print:py-0.5">
                          <td className="py-1 pr-2">
                            {b.nama}
                            {b.ket && <span className="text-muted"> ({b.ket})</span>}
                          </td>
                          <td className="px-2 py-1 text-right whitespace-nowrap">{b.pcs} pcs</td>
                          <td className="py-1 pl-2 text-right whitespace-nowrap">{rupiah(b.nilai)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </li>
        ))}
        {o.catatan.trim() && <li className="whitespace-pre-line">{o.catatan.trim()}</li>}
      </ol>

      <p className="mt-4 print:mt-1.5">{isiTemplate(t.faktur_penutup, isian)}</p>

      <div className="break-inside-avoid">
        <p className="mt-6 text-right print:mt-1">
          {o.tempat.trim() || <Kosong lebar="w-32" />}, {tanggalPanjang(o.tglSurat)}
        </p>

        <section className="mt-4 grid grid-cols-2 gap-10 text-center print:mt-1">
          <div>
            <p>Pihak Pertama,</p>
            <div className="flex h-32 items-center justify-center print:h-14">
              {ttdUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ttdUrl} alt={`Tanda tangan ${penjual}`} className="max-h-28 w-auto object-contain print:max-h-14" />
              )}
            </div>
            <p className="border-t border-ink pt-1 font-semibold">{penjual}</p>
            <p className="text-sm text-muted">{[d.usaha.penandatangan_jabatan, d.usaha.nama_usaha].filter(Boolean).join(' · ')}</p>
          </div>
          <div>
            <p>Pihak Kedua,</p>
            <div className="relative flex h-32 items-center justify-start pl-2 print:h-14">
              {t.faktur_meterai && (
                <span className="flex h-20 w-24 items-center print:h-12 print:w-20 justify-center border border-dashed border-ink/50 text-center text-[0.6875rem] leading-tight text-muted">
                  Meterai
                  <br />
                  Rp10.000
                </span>
              )}
            </div>
            <p className="border-t border-ink pt-1 font-semibold">{d.customer.nama || <>&nbsp;</>}</p>
            <p className="text-sm text-muted">{t.faktur_label_pembeli}</p>
          </div>
        </section>
        <SloganDokumen logoUrl={logoUrl} teks={t.slogan} className="mt-6 print:mt-1.5 print:pt-1.5" />
      </div>
    </article>
  )
}
