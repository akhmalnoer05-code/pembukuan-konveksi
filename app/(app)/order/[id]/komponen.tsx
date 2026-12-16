'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { Field, Input, Select, kelasTombol } from '@/components/ui'
import { FotoNota, InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import { JENIS_BAYAR, METODE_BAYAR, STATUS_ORDER } from '@/lib/konstanta'
import { angka, hariIni } from '@/lib/format'
import type { Hasil } from '@/lib/hasil'
import { catatPembayaran, isiHppStandar, pakaiBahan, tambahBiaya, tambahReject, ubahStatus } from '../actions'

export function PilihStatus({ id, status }: { id: string; status: string }) {
  const [nilai, setNilai] = useState(status)
  const [jalan, mulai] = useTransition()
  const [galat, setGalat] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="ubah-status" className="sr-only">
        Status order
      </label>
      <Select
        id="ubah-status"
        value={nilai}
        disabled={jalan}
        className="min-w-40 font-semibold"
        onChange={(e) => {
          const v = e.target.value
          setNilai(v)
          mulai(async () => {
            const r = await ubahStatus(id, v)
            if (r && !r.ok) {
              setGalat(r.pesan)
              setNilai(status)
            } else setGalat(null)
          })
        }}
      >
        {STATUS_ORDER.map((s) => (
          <option key={s.value} value={s.value}>
            Status: {s.label}
          </option>
        ))}
      </Select>
      {galat && <p className="text-xs font-medium text-keluar">{galat}</p>}
    </div>
  )
}

type Lot = { id: string; bahan: string; warna: string | null; label: string | null; satuan: string; sisa: number; supplier_nama: string | null }

export function FormPakaiBahan({ orderId, stok, tglOrder }: { orderId: string; stok: Lot[]; tglOrder: string }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(pakaiBahan.bind(null, orderId), null)
  const [lotId, setLotId] = useState('')
  const [jumlah, setJumlah] = useState('')
  const [tgl, setTgl] = useState(tglOrder)
  const lot = stok.find((l) => l.id === lotId)
  useEffect(() => {
    if (hasil?.ok) setJumlah('')
  }, [hasil])

  if (stok.length === 0)
    return (
      <p className="text-sm text-muted">
        Stok bahan kosong. Kalau ada tambahan kain atau rib untuk order ini, klik <span className="font-semibold text-ink">Catat bahan baru</span>{' '}
        di kanan atas, simpan notanya, lalu kamu kembali ke sini untuk memakainya.
      </p>
    )

  return (
    <Formulir aksi={aksi} className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-start">
      <Field label="Bahan dari stok" htmlFor="lot">
        <Select id="lot" name="lot_id" required value={lotId} onChange={(e) => setLotId(e.target.value)}>
          <option value="">Pilih rol atau bahan</option>
          {stok.map((l) => (
            <option key={l.id} value={l.id}>
              {[l.bahan, l.warna, l.label].filter(Boolean).join(' · ')} — sisa {angka(l.sisa)} {l.satuan}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label={`Dipakai (${lot?.satuan ?? 'kg'})`}
        htmlFor="jumlah"
        hint={
          lot ? (
            <button type="button" className="font-semibold text-indigo hover:underline" onClick={() => setJumlah(String(lot.sisa).replace('.', ','))}>
              Pakai semua sisa ({angka(lot.sisa)})
            </button>
          ) : undefined
        }
      >
        <Input id="jumlah" name="jumlah" inputMode="decimal" required placeholder="mis. 12,5" value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
      </Field>
      <Field
        label="Tanggal"
        htmlFor="tgl-pakai"
        hint={
          tgl === tglOrder ? (
            'Sama dengan tanggal order'
          ) : (
            <button type="button" className="font-semibold text-indigo hover:underline" onClick={() => setTgl(tglOrder)}>
              Samakan dengan tanggal order
            </button>
          )
        }
      >
        <Input id="tgl-pakai" name="tgl" type="date" required value={tgl} onChange={(e) => setTgl(e.target.value)} />
      </Field>
      <TombolKirim className="sm:mt-[1.625rem]">Catat pemakaian</TombolKirim>
      <div className="sm:col-span-4">
        <PesanHasil hasil={hasil} />
      </div>
    </Formulir>
  )
}

export function FormBiaya({ orderId }: { orderId: string }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(tambahBiaya.bind(null, orderId), null)
  const [kunci, setKunci] = useState(0)
  useEffect(() => {
    if (hasil?.ok) setKunci((k) => k + 1)
  }, [hasil])
  return (
    <Formulir key={kunci} aksi={aksi} className="grid gap-3 sm:grid-cols-[2fr_1.2fr_1.4fr_auto] sm:items-end">
      <Field label="Nama biaya" htmlFor="nama-biaya">
        <Input id="nama-biaya" name="nama_biaya" list="saran-biaya" required placeholder="mis. Sablon" />
        <datalist id="saran-biaya">
          {['Sablon', 'Bordir', 'Label', 'Hangtag', 'Packing', 'Jahit', 'Potong'].map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>
      <Field label="Dihitung" htmlFor="cara">
        <Select id="cara" name="cara_hitung" defaultValue="per_pcs">
          <option value="per_pcs">Per pcs</option>
          <option value="total">Total sekali</option>
        </Select>
      </Field>
      <Field label="Nominal" htmlFor="nominal-biaya">
        <InputRupiah id="nominal-biaya" name="nominal" required />
      </Field>
      <TombolKirim>Tambah biaya</TombolKirim>
      <div className="sm:col-span-4">
        <PesanHasil hasil={hasil} />
      </div>
    </Formulir>
  )
}

export function FormBayar({
  orderId,
  sisa,
  sudahAdaBayar,
  rekeningDefault,
}: {
  orderId: string
  sisa: number
  sudahAdaBayar: boolean
  rekeningDefault: string
}) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(catatPembayaran.bind(null, orderId), null)
  const [nominal, setNominal] = useState(0)
  const [jenis, setJenis] = useState(sudahAdaBayar ? 'cicilan' : 'dp')
  const [metode, setMetode] = useState('transfer')
  const [kunci, setKunci] = useState(0)
  useEffect(() => {
    if (hasil?.ok) {
      setNominal(0)
      setKunci((k) => k + 1)
    }
  }, [hasil])

  return (
    <Formulir key={kunci} aksi={aksi} className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Nominal"
        htmlFor="nominal-bayar"
        hint={
          sisa > 0 ? (
            <button
              type="button"
              className="font-semibold text-indigo hover:underline"
              onClick={() => {
                setNominal(sisa)
                setJenis('pelunasan')
              }}
            >
              Isi sisa tagihan
            </button>
          ) : undefined
        }
      >
        <InputRupiah id="nominal-bayar" name="nominal" required value={nominal} onNilai={setNominal} />
      </Field>
      <Field label="Tanggal" htmlFor="tgl-bayar">
        <Input id="tgl-bayar" name="tgl" type="date" defaultValue={hariIni()} />
      </Field>
      <Field label="Jenis" htmlFor="jenis">
        <Select id="jenis" name="jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
          {JENIS_BAYAR.map((j) => (
            <option key={j.value} value={j.value}>
              {j.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Metode" htmlFor="metode">
        <Select id="metode" name="metode" value={metode} onChange={(e) => setMetode(e.target.value)}>
          {METODE_BAYAR.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>
      </Field>
      {metode === 'transfer' && (
        <Field label="Rekening tujuan" htmlFor="rekening">
          <Input id="rekening" name="rekening" defaultValue={rekeningDefault} />
        </Field>
      )}
      <Field label="Catatan" htmlFor="catatan-bayar">
        <Input id="catatan-bayar" name="catatan" />
      </Field>
      <div className="sm:col-span-2">
        <FotoNota name="bukti" folder="bukti-bayar" label="Bukti transfer (opsional)" />
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <PesanHasil hasil={hasil} />
        <TombolKirim className="sm:self-start">Catat pembayaran</TombolKirim>
      </div>
    </Formulir>
  )
}

export function FormReject({ orderId, barang }: { orderId: string; barang: { nama: string; ukuran: string[] }[] }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(tambahReject.bind(null, orderId), null)
  const [nama, setNama] = useState(barang.length === 1 ? barang[0].nama : '')
  const [kunci, setKunci] = useState(0)
  useEffect(() => {
    if (hasil?.ok) setKunci((k) => k + 1)
  }, [hasil])
  const ukuran = barang.find((b) => b.nama === nama)?.ukuran ?? []
  return (
    <Formulir key={kunci} aksi={aksi} className="grid gap-3 sm:grid-cols-6 sm:items-end">
      <Field label="Jenis" htmlFor="rj-jenis" className="sm:col-span-2">
        <Select id="rj-jenis" name="jenis" defaultValue="reject">
          <option value="reject">Reject (cacat produksi)</option>
          <option value="rusak">Rusak</option>
          <option value="sisa">Sisa / lebih</option>
        </Select>
      </Field>
      <Field label="Barang" htmlFor="rj-barang" className="sm:col-span-2">
        <Select id="rj-barang" name="nama_barang" value={nama} onChange={(e) => setNama(e.target.value)}>
          <option value="">Semua / tidak spesifik</option>
          {barang.map((b) => (
            <option key={b.nama} value={b.nama}>
              {b.nama}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Ukuran" htmlFor="rj-ukuran">
        <Select id="rj-ukuran" name="ukuran" defaultValue="">
          <option value="">–</option>
          {(ukuran.length ? ukuran : ['XS', 'S', 'M', 'L', 'XL', 'XXL']).map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Jumlah (pcs)" htmlFor="rj-qty">
        <Input id="rj-qty" name="qty" inputMode="numeric" required placeholder="0" className="angka text-right" />
      </Field>
      <Field label="Tanggal" htmlFor="rj-tgl" className="sm:col-span-2">
        <Input id="rj-tgl" name="tgl" type="date" defaultValue={hariIni()} />
      </Field>
      <Field label="Catatan" htmlFor="rj-catatan" className="sm:col-span-4">
        <Input id="rj-catatan" name="catatan" placeholder="mis. sablon luntur, jahitan miring, kelebihan potong" />
      </Field>
      <div className="flex flex-col gap-2 sm:col-span-6">
        <PesanHasil hasil={hasil} />
        <TombolKirim className="sm:self-start">Catat</TombolKirim>
      </div>
    </Formulir>
  )
}

export function TombolHppStandar({ orderId, label }: { orderId: string; label: string }) {
  const [jalan, mulai] = useTransition()
  const [pesan, setPesan] = useState<Hasil>(null)
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={jalan}
        className={kelasTombol('utama', 'self-start')}
        onClick={() => mulai(async () => setPesan(await isiHppStandar(orderId)))}
      >
        {label}
      </button>
      <PesanHasil hasil={pesan} />
    </div>
  )
}
