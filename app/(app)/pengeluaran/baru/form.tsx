'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { Field, Input, Select } from '@/components/ui'
import { FotoNota, InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import { hariIni } from '@/lib/format'
import type { Hasil } from '@/lib/hasil'
import { catatPengeluaran } from '../actions'

const KUNCI_ORDER = 'konveksi:order-terakhir'

export function FormPengeluaran({
  orders,
  kategori,
  orderAwal,
}: {
  orders: { id: string; kode: string; customer_nama: string | null }[]
  kategori: { id: string; nama: string }[]
  orderAwal?: string
}) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(catatPengeluaran, null)
  const [orderId, setOrderId] = useState(orderAwal ?? '')
  const [kat, setKat] = useState('')
  const [nominal, setNominal] = useState(0)
  const [kunci, setKunci] = useState(0)

  useEffect(() => {
    if (orderAwal) return
    try {
      const t = localStorage.getItem(KUNCI_ORDER)
      if (t && orders.some((o) => o.id === t)) setOrderId(t)
    } catch {}
  }, [orderAwal, orders])

  useEffect(() => {
    if (!hasil?.ok) return
    try {
      localStorage.setItem(KUNCI_ORDER, orderId)
    } catch {}
    setNominal(0)
    setKunci((k) => k + 1)
  }, [hasil]) // eslint-disable-line react-hooks/exhaustive-deps

  if (orders.length === 0)
    return (
      <p className="panel p-5 text-sm text-muted">
        Belum ada order. Pengeluaran selalu dicatat ke satu order, jadi buat order dulu di menu Order.
      </p>
    )

  return (
    <Formulir key={kunci} aksi={aksi} className="panel flex flex-col gap-5 p-4 sm:p-6">
      <Field label="Nominal" htmlFor="nominal">
        <InputRupiah id="nominal" name="nominal" required autoFocus value={nominal} onNilai={setNominal} className="text-xl" />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Kategori</legend>
        <div className="flex flex-wrap gap-2">
          {kategori.map((k) => (
            <label key={k.id} className="cursor-pointer">
              <input type="radio" name="kategori_id" value={k.id} checked={kat === k.id} onChange={() => setKat(k.id)} className="peer sr-only" required />
              <span className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 peer-checked:border-indigo peer-checked:bg-indigo peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo hover:border-faint">
                {k.nama}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Untuk order" htmlFor="order" hint="Wajib. Order terakhir yang kamu pakai akan terpilih otomatis.">
        <Select id="order" name="order_id" required value={orderId} onChange={(e) => setOrderId(e.target.value)}>
          <option value="">Pilih order</option>
          {orders.map((o) => (
            <option key={o.id} value={o.id}>
              {o.kode}
              {o.customer_nama ? ` (${o.customer_nama})` : ''}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal" htmlFor="tgl">
          <Input id="tgl" name="tgl" type="date" defaultValue={hariIni()} />
        </Field>
        <Field label="Catatan" htmlFor="catatan">
          <Input id="catatan" name="catatan" placeholder="mis. Grab ambil kain hitam" />
        </Field>
      </div>

      <FotoNota name="foto_nota" folder="pengeluaran" />

      <PesanHasil hasil={hasil} />
      {hasil?.ok && hasil.id && (
        <p className="-mt-2 text-sm">
          <Link href={`/order/${hasil.id}?tab=pengeluaran`} className="font-semibold text-indigo hover:underline">
            Lihat pengeluaran order ini
          </Link>
        </p>
      )}
      <TombolKirim className="w-full sm:w-auto sm:self-start">Catat pengeluaran</TombolKirim>
    </Formulir>
  )
}
