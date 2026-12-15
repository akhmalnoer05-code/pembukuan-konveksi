'use client'

import { useActionState, useEffect, useState } from 'react'
import { Pencil } from 'lucide-react'
import { Field, Input, Select, kelasTombol } from '@/components/ui'
import { PesanHasil, TombolHapus, TombolKirim, Formulir } from '@/components/form'
import { JENIS_SUPPLIER } from '@/lib/konstanta'
import type { Hasil } from '@/lib/hasil'
import { hapusMaster, simpanMaster } from './actions'

type Jenis = 'customer' | 'supplier' | 'kategori'
type Row = Record<string, string | number | null>

function Isian({ jenis, r }: { jenis: Jenis; r?: Row }) {
  const v = (k: string) => (r?.[k] ?? '') as string
  if (jenis === 'customer')
    return (
      <>
        <Field label="Nama" htmlFor={`nama-${r?.id ?? 'baru'}`}>
          <Input id={`nama-${r?.id ?? 'baru'}`} name="nama" required defaultValue={v('nama')} />
        </Field>
        <Field label="Kota" htmlFor={`kota-${r?.id ?? 'baru'}`}>
          <Input id={`kota-${r?.id ?? 'baru'}`} name="kota" defaultValue={v('kota')} />
        </Field>
        <Field label="No. WhatsApp" htmlFor={`wa-${r?.id ?? 'baru'}`}>
          <Input id={`wa-${r?.id ?? 'baru'}`} name="no_wa" inputMode="tel" defaultValue={v('no_wa')} />
        </Field>
        <Field label="Alamat kirim" htmlFor={`alamat-${r?.id ?? 'baru'}`}>
          <Input id={`alamat-${r?.id ?? 'baru'}`} name="alamat" defaultValue={v('alamat')} />
        </Field>
      </>
    )
  if (jenis === 'supplier')
    return (
      <>
        <Field label="Nama" htmlFor={`nama-${r?.id ?? 'baru'}`}>
          <Input id={`nama-${r?.id ?? 'baru'}`} name="nama" required defaultValue={v('nama')} />
        </Field>
        <Field label="Jenis" htmlFor={`jenis-${r?.id ?? 'baru'}`}>
          <Select id={`jenis-${r?.id ?? 'baru'}`} name="jenis" defaultValue={v('jenis') || 'kain'}>
            {JENIS_SUPPLIER.map((j) => (
              <option key={j.value} value={j.value}>
                {j.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Kontak" htmlFor={`kontak-${r?.id ?? 'baru'}`}>
          <Input id={`kontak-${r?.id ?? 'baru'}`} name="kontak" defaultValue={v('kontak')} />
        </Field>
        <Field label="Catatan" htmlFor={`catatan-${r?.id ?? 'baru'}`}>
          <Input id={`catatan-${r?.id ?? 'baru'}`} name="catatan" defaultValue={v('catatan')} />
        </Field>
      </>
    )
  return (
    <>
      <Field label="Nama kategori" htmlFor={`nama-${r?.id ?? 'baru'}`}>
        <Input id={`nama-${r?.id ?? 'baru'}`} name="nama" required defaultValue={v('nama')} />
      </Field>
      <Field label="Urutan tampil" htmlFor={`urutan-${r?.id ?? 'baru'}`} hint="Angka kecil tampil lebih dulu.">
        <Input id={`urutan-${r?.id ?? 'baru'}`} name="urutan" inputMode="numeric" defaultValue={String(r?.urutan ?? 100)} />
      </Field>
    </>
  )
}

export function FormTambah({ jenis, label }: { jenis: Jenis; label: string }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanMaster.bind(null, jenis, null), null)
  const [k, setK] = useState(0)
  useEffect(() => {
    if (hasil?.ok) setK((x) => x + 1)
  }, [hasil])
  return (
    <Formulir key={k} aksi={aksi} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <Isian jenis={jenis} />
      <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-4">
        <PesanHasil hasil={hasil} />
        <TombolKirim className="sm:self-start">{label}</TombolKirim>
      </div>
    </Formulir>
  )
}

export function BarisMaster({
  jenis,
  r,
  judul,
  sub,
  bolehUbah,
}: {
  jenis: Jenis
  r: Row
  judul: string
  sub?: string
  bolehUbah: boolean
}) {
  const [buka, setBuka] = useState(false)
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanMaster.bind(null, jenis, String(r.id)), null)
  useEffect(() => {
    if (hasil?.ok) setBuka(false)
  }, [hasil])
  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{judul}</p>
          {sub && <p className="truncate text-sm text-muted">{sub}</p>}
        </div>
        {bolehUbah && (
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" className={kelasTombol('polos', 'min-h-11 px-2.5 text-sm')} onClick={() => setBuka((b) => !b)} aria-expanded={buka}>
              <Pencil size={15} aria-hidden /> <span className="sr-only sm:not-sr-only">Ubah</span>
            </button>
            <TombolHapus kecil aksi={hapusMaster.bind(null, jenis, String(r.id))} />
          </div>
        )}
      </div>
      {buka && (
        <Formulir aksi={aksi} className="mt-3 grid gap-3 rounded-[12px] bg-ground p-3 sm:grid-cols-2">
          <Isian jenis={jenis} r={r} />
          <div className="flex flex-col gap-2 sm:col-span-2">
            <PesanHasil hasil={hasil} />
            <div className="flex gap-2">
              <TombolKirim>Simpan perubahan</TombolKirim>
              <button type="button" className={kelasTombol('polos')} onClick={() => setBuka(false)}>
                Batal
              </button>
            </div>
          </div>
        </Formulir>
      )}
    </li>
  )
}
