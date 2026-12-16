'use client'

import { useState, useTransition } from 'react'
import { Loader2, Pencil } from 'lucide-react'
import { tanggalPendek } from '@/lib/format'
import type { Hasil } from '@/lib/hasil'

/** Tanggal yang bisa diubah di tempat: klik, pilih tanggal, simpan. */
export function UbahTanggal({
  tgl,
  simpan,
  label = 'Ubah tanggal',
  bolehUbah = true,
}: {
  tgl: string
  simpan: (tgl: string) => Promise<Hasil>
  label?: string
  bolehUbah?: boolean
}) {
  const [buka, setBuka] = useState(false)
  const [nilai, setNilai] = useState(tgl)
  const [jalan, mulai] = useTransition()
  const [galat, setGalat] = useState<string | null>(null)

  if (!bolehUbah) return <span>{tanggalPendek(tgl)}</span>
  if (!buka)
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="inline-flex items-center gap-1 rounded-md underline decoration-line-strong decoration-dotted underline-offset-4 hover:text-indigo hover:decoration-indigo"
        aria-label={`${label}: ${tanggalPendek(tgl)}`}
      >
        {tanggalPendek(tgl)}
        <Pencil size={12} aria-hidden />
      </button>
    )
  return (
    <span className="inline-flex flex-wrap items-center gap-2 align-middle">
      <input
        type="date"
        aria-label={label}
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        className="field-input h-9 w-auto px-2 py-1 text-sm"
        autoFocus
      />
      <button
        type="button"
        disabled={jalan || !nilai}
        className="inline-flex h-9 items-center gap-1 rounded-md bg-indigo px-3 text-sm font-semibold text-white disabled:opacity-60"
        onClick={() =>
          mulai(async () => {
            const r = await simpan(nilai)
            if (r && !r.ok) setGalat(r.pesan ?? 'Gagal menyimpan tanggal.')
            else {
              setGalat(null)
              setBuka(false)
            }
          })
        }
      >
        {jalan && <Loader2 size={14} className="animate-spin" aria-hidden />}
        Simpan
      </button>
      <button type="button" className="h-9 rounded-md px-2 text-sm text-muted hover:text-ink" onClick={() => (setBuka(false), setNilai(tgl))}>
        Batal
      </button>
      {galat && <span className="text-xs font-medium text-keluar">{galat}</span>}
    </span>
  )
}
