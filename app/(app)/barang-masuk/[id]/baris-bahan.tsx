'use client'

import { useActionState, useEffect, useState } from 'react'
import { Pencil } from 'lucide-react'
import { Field, Input, Lencana, kelasTombol } from '@/components/ui'
import { Formulir, InputRupiah, PesanHasil, TombolKirim } from '@/components/form'
import { angka, parseDesimal, rupiah } from '@/lib/format'
import type { Hasil } from '@/lib/hasil'
import { ubahBahan } from '../actions'

type Lot = {
  id: string
  bahan: string
  warna: string | null
  label: string | null
  satuan: string
  jumlah_awal: number
  harga: number
  harga_per_satuan: number
  terpakai: number
  sisa: number
}

export function BarisBahan({ purchaseId, l, bolehUbah }: { purchaseId: string; l: Lot; bolehUbah: boolean }) {
  const [buka, setBuka] = useState(false)
  const [hasil, aksi] = useActionState<Hasil, FormData>(ubahBahan.bind(null, purchaseId, l.id), null)
  const [jumlah, setJumlah] = useState(String(l.jumlah_awal).replace('.', ','))
  const [harga, setHarga] = useState(Number(l.harga))
  useEffect(() => {
    if (hasil?.ok) setBuka(false)
  }, [hasil])
  const per = parseDesimal(jumlah) > 0 ? Math.round(harga / parseDesimal(jumlah)) : 0

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium">{[l.bahan, l.warna, l.label].filter(Boolean).join(' · ')}</p>
          <p className="angka text-sm text-muted">
            {angka(l.jumlah_awal)} {l.satuan} · {rupiah(l.harga_per_satuan)}/{l.satuan} · sisa {angka(l.sisa)} {l.satuan}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {Number(l.terpakai) > 0 && <Lencana>terpakai {angka(l.terpakai)}</Lencana>}
          <span className="angka font-semibold">{rupiah(l.harga)}</span>
          {bolehUbah && !buka && (
            <button type="button" className={kelasTombol('polos', 'min-h-11 px-3 text-sm')} onClick={() => setBuka(true)}>
              <Pencil size={15} aria-hidden /> Ubah
            </button>
          )}
        </div>
      </div>
      {!buka && hasil?.ok && <PesanHasil hasil={hasil} />}
      {buka && (
        <Formulir aksi={aksi} className="mt-3 grid gap-3 rounded-[12px] bg-ground/70 p-3 sm:grid-cols-4 sm:items-end">
          <Field label={`Berat / jumlah (${l.satuan})`} htmlFor={`jm-${l.id}`} hint={Number(l.terpakai) > 0 ? `Minimal ${angka(l.terpakai)} (sudah terpakai)` : undefined}>
            <Input id={`jm-${l.id}`} name="jumlah_awal" inputMode="decimal" required value={jumlah} onChange={(e) => setJumlah(e.target.value)} className="angka text-right" />
          </Field>
          <Field label="Harga total" htmlFor={`hg-${l.id}`} hint={per ? `= ${rupiah(per)}/${l.satuan}` : undefined}>
            <InputRupiah id={`hg-${l.id}`} name="harga" value={harga} onNilai={setHarga} />
          </Field>
          <Field label="Warna" htmlFor={`wr-${l.id}`}>
            <Input id={`wr-${l.id}`} name="warna" defaultValue={l.warna ?? ''} />
          </Field>
          <Field label="Label" htmlFor={`lb-${l.id}`}>
            <Input id={`lb-${l.id}`} name="label" placeholder="mis. Rol 1" defaultValue={l.label ?? ''} />
          </Field>
          <div className="flex flex-col gap-2 sm:col-span-4">
            <PesanHasil hasil={hasil} />
            <div className="flex gap-2">
              <TombolKirim>Simpan</TombolKirim>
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
