'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Download, Minus, Pencil, Plus } from 'lucide-react'
import { Field, Input, Judul, Textarea, kelasTombol } from '@/components/ui'
import { LembarSurat, type OpsiSurat } from '@/components/faktur-kesepakatan'
import { PilihPenanda } from '@/components/pilih-penanda'
import { SkalaKertas } from '@/components/skala-kertas'
import type { DataInvoice } from '@/components/invoice'
import { rupiah } from '@/lib/format'

export function AturSurat({
  arsip,
  penanda,
  orderId,
  d,
  logoUrl,
  ttdUrl,
  hariIni,
}: {
  arsip?: React.ReactNode
  penanda: { daftar: { id: string; nama: string; jabatan: string | null }[]; namaBawaan: string | null }
  orderId: string
  d: DataInvoice
  logoUrl: string | null
  ttdUrl: string | null
  hariIni: string
}) {
  const [o, setO] = useState<OpsiSurat>({ tglSurat: hariIni, tempat: '', jatuhTempo: '', rincian: d.items.length <= 3, catatan: '', barisBayar: 3 })
  const set = <K extends keyof OpsiSurat>(k: K, v: OpsiSurat[K]) => setO((x) => ({ ...x, [k]: v }))
  const sisa = Math.max(0, Number(d.order.sisa))
  const namaFile = `Faktur ${d.order.kode} ${d.customer.nama ?? ''}`.trim()

  return (
    <>
      <div className="no-print">
        <Judul
          kembali={`/order/${orderId}`}
          judul="Faktur & kesepakatan pembayaran"
          aksi={
            <Link href="/pengaturan#template" className={kelasTombol('kedua')}>
              <Pencil size={16} aria-hidden /> Ubah poin & teks faktur
            </Link>
          }
          sub="Faktur yang ditandatangani kamu dan customer di atas meterai, berisi kesepakatan sisa pembayaran dan batas waktunya. Isinya ikut data order dan pembayaran terbaru."
        />
        {arsip}
        <section className="panel mb-5 grid gap-4 p-4 sm:grid-cols-3 sm:p-5">
          <Field label="Batas pelunasan" htmlFor="jt" hint="Kosongkan kalau mau diisi tangan bersama customer.">
            <Input id="jt" type="date" value={o.jatuhTempo} onChange={(e) => set('jatuhTempo', e.target.value)} />
          </Field>
          <Field label="Dibuat di (kota)" htmlFor="tempat" hint="Kosongkan untuk diisi tangan.">
            <Input id="tempat" placeholder="mis. Bandung" value={o.tempat} onChange={(e) => set('tempat', e.target.value)} />
          </Field>
          <div className="sm:col-span-3 sm:max-w-sm">
            <PilihPenanda orderId={orderId} daftar={penanda.daftar} terpilih={d.order.penandatangan_id ?? null} namaBawaan={penanda.namaBawaan} />
          </div>
          <Field
            label="Nomor rencana pembayaran"
            htmlFor="baris-bayar"
            hint={`Baris 1, 2, 3, … di poin 5 untuk diisi customer, total ${rupiah(sisa)}. Lebih dari 3 nomor bisa membuat faktur jadi 2 halaman.`}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={kelasTombol('kedua', 'size-11 shrink-0 px-0')}
                aria-label="Kurangi nomor"
                disabled={o.barisBayar <= 1}
                onClick={() => set('barisBayar', Math.max(1, o.barisBayar - 1))}
              >
                <Minus size={18} aria-hidden />
              </button>
              <Input
                id="baris-bayar"
                type="number"
                inputMode="numeric"
                min={1}
                max={24}
                className="w-16 text-center"
                value={o.barisBayar}
                onChange={(e) => set('barisBayar', Math.min(24, Math.max(1, Number(e.target.value) || 1)))}
              />
              <button
                type="button"
                className={kelasTombol('kedua', 'shrink-0')}
                disabled={o.barisBayar >= 24}
                onClick={() => set('barisBayar', Math.min(24, o.barisBayar + 1))}
              >
                <Plus size={18} aria-hidden /> Tambah nomor
              </button>
            </div>
          </Field>
          <Field label="Tanggal faktur" htmlFor="tgl-surat">
            <Input id="tgl-surat" type="date" value={o.tglSurat} onChange={(e) => set('tglSurat', e.target.value || hariIni)} />
          </Field>
          <Field
            label="Ketentuan tambahan khusus faktur ini (opsional)"
            htmlFor="catatan"
            className="sm:col-span-2"
            hint={
              <>
                Masuk sebagai poin terakhir faktur ini saja. Untuk mengubah poin 1, 2, 3, dst. di semua faktur,{' '}
                <Link href="/pengaturan#template" className="font-semibold text-indigo hover:underline">
                  ubah template faktur
                </Link>
                .
              </>
            }
          >
            <Textarea
              id="catatan"
              rows={2}
              placeholder="mis. Barang akan dikirim setelah pelunasan."
              value={o.catatan}
              onChange={(e) => set('catatan', e.target.value)}
            />
          </Field>
          <div className="flex flex-col justify-between gap-3">
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="size-4 accent-indigo" checked={o.rincian} onChange={(e) => set('rincian', e.target.checked)} />
              Tampilkan rincian barang
            </label>
            {d.items.length > 3 && <p className="-mt-2 text-xs text-muted">Disembunyikan otomatis supaya faktur muat 1 halaman.</p>}
            <button
              type="button"
              className={kelasTombol('utama')}
              onClick={() => {
                const judulLama = document.title
                document.title = namaFile
                window.print()
                document.title = judulLama
              }}
            >
              <Download size={18} aria-hidden /> Unduh PDF
            </button>
          </div>
          {sisa <= 0 && (
            <p className="rounded-[10px] bg-waspada-soft px-3 py-2 text-sm text-waspada sm:col-span-3">
              Order ini sudah lunas, jadi sisa pembayaran di faktur tertulis {rupiah(0)}.
            </p>
          )}
          <p className="text-xs text-muted sm:col-span-3">
            Unduh PDF membuka dialog cetak; pilih “Simpan sebagai PDF”. Kirim ke customer, minta dicetak, ditandatangani di atas meterai Rp10.000,
            lalu dikembalikan (foto atau aslinya). Simpan satu rangkap untukmu.
          </p>
        </section>
      </div>
      <SkalaKertas>
        <LembarSurat d={d} logoUrl={logoUrl} ttdUrl={ttdUrl} o={o} />
      </SkalaKertas>
    </>
  )
}
