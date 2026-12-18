'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { pilihPenandatangan } from '@/app/(app)/order/actions'

/** Pilih siapa yang tanda tangan di invoice & faktur order ini. */
export function PilihPenanda({
  orderId,
  daftar,
  terpilih,
  namaBawaan,
}: {
  orderId: string
  daftar: { id: string; nama: string; jabatan: string | null }[]
  terpilih: string | null
  namaBawaan: string | null
}) {
  const router = useRouter()
  const [nilai, setNilai] = useState(terpilih ?? '')
  const [jalan, mulai] = useTransition()
  const [galat, setGalat] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="pilih-penanda" className="text-sm font-semibold">
        Penanda tangan
      </label>
      <div className="flex items-center gap-2">
        <select
          id="pilih-penanda"
          className="field-input"
          value={nilai}
          disabled={jalan}
          onChange={(e) => {
            const v = e.target.value
            setNilai(v)
            mulai(async () => {
              const r = await pilihPenandatangan(orderId, v || null)
              if (r && !r.ok) setGalat(r.pesan ?? 'Gagal mengganti penanda tangan.')
              else {
                setGalat(null)
                router.refresh()
              }
            })
          }}
        >
          <option value="">Bawaan{namaBawaan ? ` (${namaBawaan})` : ''}</option>
          {daftar.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
              {p.jabatan ? ` · ${p.jabatan}` : ''}
            </option>
          ))}
        </select>
        {jalan && <Loader2 size={18} className="animate-spin text-muted" aria-label="Menyimpan" />}
      </div>
      {galat ? (
        <p className="text-xs font-medium text-keluar">{galat}</p>
      ) : (
        <p className="text-xs text-muted">
          Dipakai di invoice dan faktur order ini.{' '}
          <Link href="/pengaturan" className="font-semibold text-indigo hover:underline">
            Atur daftar penanda tangan
          </Link>
        </p>
      )}
    </div>
  )
}
