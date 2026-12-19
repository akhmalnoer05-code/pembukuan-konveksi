import { Fragment, type ReactNode } from 'react'

/** Teks invoice & faktur yang bisa diubah pemilik. Yang kosong memakai teks bawaan. */
export type TemplateDokumen = {
  invoice_judul: string
  invoice_salam: string
  slogan: string
  faktur_judul: string
  faktur_pembuka: string
  faktur_poin: string
  faktur_penutup: string
  faktur_label_pembeli: string
  faktur_meterai: boolean
}

export const TEMPLATE_BAWAAN: TemplateDokumen = {
  invoice_judul: 'Invoice',
  invoice_salam: 'Hormat kami,',
  slogan: 'Stitching the Future.',
  faktur_judul: 'FAKTUR & KESEPAKATAN PEMBAYARAN',
  faktur_pembuka: 'Dengan ini kedua pihak menyepakati hal-hal berikut:',
  faktur_poin: [
    'Pihak Kedua telah memesan barang kepada Pihak Pertama dengan kode order **{kode_order}** (invoice {no_invoice}) tanggal {tgl_order}, sebanyak {pcs} pcs dengan nilai total **{total}** (*{total_terbilang}*).',
    'Sampai dengan faktur ini dibuat, Pihak Kedua telah membayar sebesar {dibayar}{rincian_bayar}, sehingga **sisa pembayaran** yang masih perlu diselesaikan Pihak Kedua kepada Pihak Pertama adalah sebesar **{sisa}** (*{sisa_terbilang}*).',
    'Pihak Kedua bersedia menyelesaikan sisa pembayaran tersebut paling lambat tanggal {batas_pelunasan}{rekening}.',
    'Apabila terjadi keterlambatan pembayaran, kedua pihak sepakat menyelesaikannya secara musyawarah terlebih dahulu. Apabila tidak tercapai kesepakatan, penyelesaian dilakukan sesuai ketentuan hukum yang berlaku di Indonesia.',
    'Total yang harus dibayar Pihak Kedua adalah **{sisa}**. Tanggal dan jumlah tiap pembayaran diisi Pihak Kedua pada tabel berikut, dengan jumlah keseluruhan sama dengan total tersebut. {jadwal_bayar}',
  ].join('\n'),
  faktur_penutup:
    'Faktur dan kesepakatan ini dibuat serta disetujui bersama dalam keadaan sadar dan tanpa paksaan dari pihak mana pun, rangkap 2 (dua), dan masing-masing pihak memegang satu.',
  faktur_label_pembeli: 'Pemesan',
  faktur_meterai: true,
}

/** Daftar kode isian yang bisa dipakai di poin faktur, untuk ditampilkan di Pengaturan. */
export const KODE_ISIAN: { kode: string; arti: string }[] = [
  { kode: '{kode_order}', arti: 'kode order, mis. Makassar 001' },
  { kode: '{no_invoice}', arti: 'nomor invoice' },
  { kode: '{tgl_order}', arti: 'tanggal order' },
  { kode: '{pcs}', arti: 'total pcs' },
  { kode: '{total}', arti: 'nilai total pesanan' },
  { kode: '{total_terbilang}', arti: 'nilai total dalam kata' },
  { kode: '{dibayar}', arti: 'jumlah yang sudah dibayar' },
  { kode: '{rincian_bayar}', arti: 'tanggal & nominal tiap pembayaran, dalam kurung' },
  { kode: '{sisa}', arti: 'sisa pembayaran' },
  { kode: '{sisa_terbilang}', arti: 'sisa pembayaran dalam kata' },
  { kode: '{jadwal_bayar}', arti: 'tabel rencana pembayaran 1, 2, 3, … untuk diisi customer, dengan total yang harus dibayar' },
  { kode: '{batas_pelunasan}', arti: 'tanggal batas pelunasan (atau garis kosong)' },
  { kode: '{rekening}', arti: '“melalui transfer ke rekening …” dari Pengaturan' },
  { kode: '{nama_usaha}', arti: 'nama usaha' },
  { kode: '{nama_customer}', arti: 'nama customer' },
]

/** Gabungkan template tersimpan dengan bawaan; teks kosong kembali ke bawaan. */
export function gabungTemplate(simpan: unknown): TemplateDokumen {
  const t = (simpan && typeof simpan === 'object' ? simpan : {}) as Partial<Record<keyof TemplateDokumen, unknown>>
  const hasil = { ...TEMPLATE_BAWAAN }
  for (const k of Object.keys(TEMPLATE_BAWAAN) as (keyof TemplateDokumen)[]) {
    const v = t[k]
    if (k === 'faktur_meterai') {
      if (typeof v === 'boolean') hasil.faktur_meterai = v
    } else if (typeof v === 'string' && v.trim()) {
      ;(hasil as Record<string, unknown>)[k] = v
    }
  }
  return hasil
}

/** Poin faktur: satu poin per baris, baris kosong diabaikan. */
export function pecahPoin(teks: string): string[] {
  return teks
    .split('\n')
    .map((b) => b.trim())
    .filter(Boolean)
}

/**
 * Ubah teks template jadi elemen: {kode} diganti nilainya, **tebal** dan *miring* didukung.
 * Kode yang tidak dikenal dibiarkan apa adanya supaya salah ketik terlihat.
 */
export function isiTemplate(teks: string, nilai: Record<string, ReactNode>): ReactNode {
  const bagian = teks.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return bagian.map((b, i) => {
    if (/^\*\*[^*]+\*\*$/.test(b)) return <strong key={i}>{gantiKode(b.slice(2, -2), nilai)}</strong>
    if (/^\*[^*]+\*$/.test(b)) return <i key={i}>{gantiKode(b.slice(1, -1), nilai)}</i>
    return <Fragment key={i}>{gantiKode(b, nilai)}</Fragment>
  })
}

function gantiKode(teks: string, nilai: Record<string, ReactNode>): ReactNode {
  const bagian = teks.split(/(\{[a-z_]+\})/g)
  return bagian.map((b, i) => {
    const m = /^\{([a-z_]+)\}$/.exec(b)
    if (m && m[1] in nilai) return <Fragment key={i}>{nilai[m[1]]}</Fragment>
    return <Fragment key={i}>{b}</Fragment>
  })
}
