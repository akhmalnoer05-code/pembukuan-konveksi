'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { FileText, Loader2, Trash2, Upload } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { kompres } from '@/components/form'
import { kelasTombol } from '@/components/ui'
import { hariIni, tanggalPendek } from '@/lib/format'
import { hapusDokumen, simpanDokumen } from '@/app/(app)/order/actions'

export type DokumenTtd = { id: string; nama_file: string | null; tipe: string | null; tgl_diterima: string; url: string | null }

const MAKS_PDF = 15 * 1024 * 1024

/** Arsip faktur yang sudah ditandatangani customer: unggah foto/scan/PDF, lihat, hapus. */
export function ArsipFakturTtd({ orderId, dokumen }: { orderId: string; dokumen: DokumenTtd[] }) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [tgl, setTgl] = useState(hariIni())
  const [status, setStatus] = useState<string | null>(null)
  const [galat, setGalat] = useState<string | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const [jalan, mulai] = useTransition()

  async function unggah(files: FileList | null) {
    if (!files?.length) return
    setSibuk(true)
    setGalat(null)
    const sb = createClient()
    let berhasil = 0
    for (const [i, f] of [...files].entries()) {
      setStatus(`Mengunggah ${i + 1} dari ${files.length}…`)
      try {
        const pdf = f.type === 'application/pdf'
        if (!pdf && !f.type.startsWith('image/')) throw new Error(`${f.name}: hanya foto atau PDF.`)
        if (pdf && f.size > MAKS_PDF) throw new Error(`${f.name}: PDF lebih dari 15 MB.`)
        const isi = pdf ? f : await kompres(f, 2400, 0.85)
        const path = `faktur-ttd/${orderId}/${crypto.randomUUID()}.${pdf ? 'pdf' : 'jpg'}`
        const { error } = await sb.storage.from('nota').upload(path, isi, { contentType: pdf ? 'application/pdf' : 'image/jpeg' })
        if (error) throw new Error(`${f.name}: gagal diunggah.`)
        const r = await simpanDokumen(orderId, { path, nama_file: f.name, tipe: pdf ? 'pdf' : 'foto', tgl_diterima: tgl })
        if (r && !r.ok) throw new Error(r.pesan ?? `${f.name}: gagal disimpan.`)
        berhasil++
      } catch (e) {
        setGalat(e instanceof Error ? e.message : 'Gagal mengunggah.')
      }
    }
    setStatus(berhasil ? `${berhasil} file tersimpan.` : null)
    setSibuk(false)
    if (input.current) input.current.value = ''
    router.refresh()
  }

  return (
    <section className="panel mb-5 flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">Faktur yang sudah ditandatangani</h2>
          <p className="text-sm text-muted">Simpan foto atau scan faktur yang dikembalikan customer setelah ditandatangani di atas meterai.</p>
        </div>
        {dokumen.length > 0 && <span className="rounded-full bg-masuk-soft px-3 py-1 text-xs font-bold text-masuk">Sudah ditandatangani</span>}
      </div>

      {dokumen.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dokumen.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-[12px] p-2 ring-1 ring-line">
              <a
                href={d.url ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-ground ring-1 ring-line"
                aria-label={`Buka ${d.nama_file ?? 'faktur'}`}
              >
                {d.tipe === 'foto' && d.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.url} alt="" className="size-full object-cover" />
                ) : (
                  <FileText size={26} className="text-muted" aria-hidden />
                )}
              </a>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{d.nama_file ?? 'Faktur'}</p>
                <p className="text-xs text-muted">Diterima {tanggalPendek(d.tgl_diterima)}</p>
                {d.url && (
                  <a href={d.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-indigo hover:underline">
                    Lihat / unduh
                  </a>
                )}
              </div>
              <button
                type="button"
                disabled={jalan}
                className="inline-flex size-11 items-center justify-center rounded-md text-muted hover:bg-ground hover:text-keluar"
                aria-label={`Hapus ${d.nama_file ?? 'faktur'}`}
                onClick={() => {
                  if (!confirm('Hapus file faktur ini?')) return
                  mulai(async () => {
                    const r = await hapusDokumen(orderId, d.id)
                    if (r && !r.ok) setGalat(r.pesan ?? 'Gagal menghapus.')
                    router.refresh()
                  })
                }}
              >
                <Trash2 size={18} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Tanggal diterima
          <input type="date" className="field-input w-auto" value={tgl} onChange={(e) => setTgl(e.target.value || hariIni())} />
        </label>
        <input
          ref={input}
          id="unggah-faktur-ttd"
          type="file"
          accept="image/*,application/pdf"
          multiple
          className="sr-only"
          onChange={(e) => unggah(e.target.files)}
        />
        <label htmlFor="unggah-faktur-ttd" className={kelasTombol(dokumen.length ? 'kedua' : 'utama', sibuk ? 'pointer-events-none opacity-60' : '')}>
          {sibuk ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Upload size={18} aria-hidden />}
          {dokumen.length ? 'Tambah file' : 'Unggah faktur bertanda tangan'}
        </label>
      </div>
      {status && <p className="text-sm text-muted">{status}</p>}
      {galat && <p className="text-sm font-medium text-keluar">{galat}</p>}
      <p className="text-xs text-muted">Bisa foto dari kamera HP atau file PDF hasil scan, satu atau beberapa halaman sekaligus.</p>
    </section>
  )
}
