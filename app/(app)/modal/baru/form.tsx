'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { Field, Input } from '@/components/ui'
import { FotoNota, InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import { hariIni } from '@/lib/format'
import { KATEGORI_MODAL } from '@/lib/konstanta'
import type { Hasil } from '@/lib/hasil'
import { catatModal } from '../actions'

export function FormModal() {
  const [hasil, aksi] = useActionState<Hasil, FormData>(catatModal, null)
  const [nominal, setNominal] = useState(0)
  const [kat, setKat] = useState('')
  const [kunci, setKunci] = useState(0)
  useEffect(() => {
    if (!hasil?.ok) return
    setNominal(0)
    setKat('')
    setKunci((k) => k + 1)
  }, [hasil])
  const contoh = KATEGORI_MODAL.find((k) => k.value === kat)?.contoh

  return (
    <Formulir key={kunci} aksi={aksi} className="panel flex flex-col gap-5 p-4 sm:p-6">
      <Field label="Nominal" htmlFor="nominal">
        <InputRupiah id="nominal" name="nominal" required autoFocus value={nominal} onNilai={setNominal} className="text-xl" />
      </Field>
      <Field label="Untuk apa" htmlFor="nama">
        <Input id="nama" name="nama" required placeholder="mis. Bikin tempat cutting, Meja sablon 2 meter" />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Kategori</legend>
        <div className="flex flex-wrap gap-2">
          {KATEGORI_MODAL.map((k) => (
            <label key={k.value} className="cursor-pointer">
              <input
                type="radio"
                name="kategori"
                value={k.value}
                checked={kat === k.value}
                onChange={() => setKat(k.value)}
                className="peer sr-only"
                required
              />
              <span className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 peer-checked:border-indigo peer-checked:bg-indigo peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo hover:border-faint">
                {k.label}
              </span>
            </label>
          ))}
        </div>
        {contoh && <p className="mt-2 text-xs text-muted">Contoh: {contoh}</p>}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal" htmlFor="tgl">
          <Input id="tgl" name="tgl" type="date" defaultValue={hariIni()} />
        </Field>
        <Field label="Catatan" htmlFor="catatan">
          <Input id="catatan" name="catatan" placeholder="mis. kayu + triplek + ongkos tukang" />
        </Field>
      </div>
      <FotoNota name="foto_nota" folder="modal" />
      <PesanHasil hasil={hasil} />
      {hasil?.ok && (
        <p className="-mt-2 text-sm">
          <Link href="/modal" className="font-semibold text-indigo hover:underline">
            Lihat semua modal usaha
          </Link>
        </p>
      )}
      <TombolKirim className="w-full sm:w-auto sm:self-start">Catat modal</TombolKirim>
    </Formulir>
  )
}
