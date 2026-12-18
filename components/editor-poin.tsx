'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { kelasTombol } from '@/components/ui'

/** Editor poin kesepakatan faktur: tiap poin kotak sendiri, bisa ditambah, dihapus, dan diurutkan. */
export function EditorPoin({ name, awal }: { name: string; awal: string[] }) {
  const [poin, setPoin] = useState<string[]>(awal.length ? awal : [''])
  const ubah = (i: number, v: string) => setPoin((p) => p.map((x, j) => (j === i ? v.replace(/\n+/g, ' ') : x)))
  const geser = (i: number, arah: -1 | 1) =>
    setPoin((p) => {
      const j = i + arah
      if (j < 0 || j >= p.length) return p
      const b = [...p]
      ;[b[i], b[j]] = [b[j], b[i]]
      return b
    })
  const tombolKecil = 'inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-ground hover:text-ink disabled:opacity-30'

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={poin.map((x) => x.trim()).filter(Boolean).join('\n')} />
      <ol className="flex flex-col gap-3">
        {poin.map((teks, i) => (
          <li key={i} className="flex gap-2 rounded-[12px] bg-ground/60 p-2.5 ring-1 ring-line">
            <span className="angka mt-2 w-6 shrink-0 text-right font-bold text-muted">{i + 1}.</span>
            <textarea
              aria-label={`Poin ${i + 1}`}
              className="field-input min-h-[5.5rem] flex-1 resize-y text-sm leading-relaxed"
              rows={3}
              value={teks}
              placeholder="Tulis isi poin…"
              onChange={(e) => ubah(i, e.target.value)}
            />
            <div className="flex shrink-0 flex-col">
              <button type="button" className={tombolKecil} disabled={i === 0} onClick={() => geser(i, -1)} aria-label={`Naikkan poin ${i + 1}`}>
                <ArrowUp size={16} aria-hidden />
              </button>
              <button
                type="button"
                className={tombolKecil}
                disabled={i === poin.length - 1}
                onClick={() => geser(i, 1)}
                aria-label={`Turunkan poin ${i + 1}`}
              >
                <ArrowDown size={16} aria-hidden />
              </button>
              <button
                type="button"
                className={`${tombolKecil} hover:text-keluar`}
                onClick={() => setPoin((p) => (p.length > 1 ? p.filter((_, j) => j !== i) : ['']))}
                aria-label={`Hapus poin ${i + 1}`}
              >
                <Trash2 size={16} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className={kelasTombol('kedua', 'self-start')} onClick={() => setPoin((p) => [...p, ''])}>
        <Plus size={16} aria-hidden /> Tambah poin {poin.length + 1}
      </button>
    </div>
  )
}
