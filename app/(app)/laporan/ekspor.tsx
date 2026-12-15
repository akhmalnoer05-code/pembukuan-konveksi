'use client'

import { useState } from 'react'
import { FileSpreadsheet, Loader2 } from 'lucide-react'
import { kelasTombol } from '@/components/ui'

type Sel = string | number | null

/** Unduh tabel laporan sebagai file Excel (.xlsx). */
export function TombolEkspor({ namaFile, judul, kolom, baris }: { namaFile: string; judul: string; kolom: string[]; baris: Sel[][] }) {
  const [jalan, setJalan] = useState(false)
  return (
    <button
      type="button"
      className={kelasTombol('kedua')}
      disabled={jalan || baris.length === 0}
      onClick={async () => {
        setJalan(true)
        try {
          const { default: writeExcelFile } = await import('write-excel-file/browser')
          const data = [
            [{ value: judul, fontWeight: 'bold' as const }],
            [],
            kolom.map((k) => ({ value: k, fontWeight: 'bold' as const })),
            ...baris.map((r) => r.map((v) => (typeof v === 'number' ? { value: v, format: '#,##0' } : { value: v ?? '' }))),
          ]
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await writeExcelFile(data as any, { columns: kolom.map((_, i) => ({ width: i === 0 ? 24 : 16 })) } as any).toFile(`${namaFile}.xlsx`)
        } finally {
          setJalan(false)
        }
      }}
    >
      {jalan ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <FileSpreadsheet size={18} aria-hidden />}
      Unduh Excel
    </button>
  )
}
