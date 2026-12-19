'use client'

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { Camera, Check, Loader2, Trash2, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { kelasTombol } from '@/components/ui'
import type { Hasil } from '@/lib/hasil'

const fmt = new Intl.NumberFormat('id-ID')

/** Input nominal Rupiah: tampil "1.250.000", terkirim sebagai angka murni lewat input tersembunyi. */
export function InputRupiah({
  name,
  defaultValue,
  value,
  onNilai,
  id,
  required,
  placeholder = '0',
  className = '',
  'aria-label': ariaLabel,
  autoFocus,
}: {
  name?: string
  defaultValue?: number | null
  value?: number | null
  onNilai?: (n: number) => void
  id?: string
  required?: boolean
  placeholder?: string
  className?: string
  'aria-label'?: string
  autoFocus?: boolean
}) {
  const terkendali = value !== undefined
  const [internal, setInternal] = useState<number>(Number(defaultValue ?? 0))
  const n = terkendali ? Number(value ?? 0) : internal
  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted">Rp</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        required={required}
        placeholder={placeholder}
        className="field-input angka pl-9 text-right"
        value={n ? fmt.format(n) : ''}
        onChange={(e) => {
          const d = e.target.value.replace(/[^\d]/g, '')
          const v = d ? Math.min(Number(d), 999_999_999_999) : 0
          if (!terkendali) setInternal(v)
          onNilai?.(v)
        }}
      />
      {name && <input type="hidden" name={name} value={n || ''} />}
    </div>
  )
}

const SedangKirim = createContext(false)

/**
 * Formulir yang memanggil server action tanpa mengosongkan isian.
 * (Atribut `action` bawaan React 19 me-reset formulir setelah dikirim, termasuk saat gagal.)
 */
export function Formulir({
  aksi,
  children,
  className,
  'aria-label': ariaLabel,
}: {
  aksi: (fd: FormData) => void
  children: ReactNode
  className?: string
  'aria-label'?: string
}) {
  const [sibuk, mulai] = useTransition()
  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sibuk) return
    const fd = new FormData(e.currentTarget)
    mulai(() => aksi(fd))
  }
  return (
    <form onSubmit={kirim} className={className} aria-label={ariaLabel} aria-busy={sibuk}>
      <SedangKirim.Provider value={sibuk}>{children}</SedangKirim.Provider>
    </form>
  )
}

export function TombolKirim({
  children,
  varian = 'utama',
  className = '',
  ...props
}: ComponentProps<'button'> & { varian?: 'utama' | 'kedua' | 'polos' | 'bahaya' }) {
  const status = useFormStatus()
  const sibuk = useContext(SedangKirim)
  const pending = status.pending || sibuk
  return (
    <button type="submit" disabled={pending || props.disabled} className={kelasTombol(varian, className)} {...props}>
      {pending && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function PesanHasil({ hasil }: { hasil: Hasil }) {
  if (!hasil) return null
  if (hasil.ok && !hasil.pesan) return null
  return (
    <p
      role={hasil.ok ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-[10px] px-3 py-2.5 text-sm font-medium ${
        hasil.ok ? 'bg-masuk-soft text-masuk' : 'bg-keluar-soft text-keluar'
      }`}
    >
      {hasil.ok ? <Check size={16} className="mt-0.5 shrink-0" aria-hidden /> : <X size={16} className="mt-0.5 shrink-0" aria-hidden />}
      {hasil.pesan}
    </p>
  )
}

/** Perkecil foto di browser sebelum diunggah (hemat kuota). */
export async function kompres(file: File, maks = 1600, kualitas = 0.75): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * skala)
  c.height = Math.round(bmp.height * skala)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return await new Promise((res) => c.toBlob((b) => res(b ?? file), 'image/jpeg', kualitas))
}

/**
 * Ambil/pilih foto nota, kompres, unggah ke Supabase Storage (bucket "nota"),
 * lalu simpan path-nya di input tersembunyi `name`.
 */
export function FotoNota({ name, folder, label = 'Foto nota' }: { name: string; folder: string; label?: string }) {
  const [path, setPath] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [status, setStatus] = useState<'kosong' | 'unggah' | 'siap' | 'galat'>('kosong')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  async function pilih(f: File | undefined) {
    if (!f) return
    setStatus('unggah')
    setPreview(URL.createObjectURL(f))
    try {
      const blob = await kompres(f)
      const p = `${folder}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`
      const { error } = await createClient().storage.from('nota').upload(p, blob, { contentType: 'image/jpeg' })
      if (error) throw error
      setPath(p)
      setStatus('siap')
    } catch {
      setStatus('galat')
      setPath('')
    }
  }

  function hapus() {
    setPath('')
    setPreview(null)
    setStatus('kosong')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input type="hidden" name={name} value={path} />
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        id={`foto-${name}`}
        onChange={(e) => pilih(e.target.files?.[0])}
      />
      {status === 'kosong' ? (
        <label htmlFor={`foto-${name}`} className={kelasTombol('kedua', 'w-full sm:w-auto')}>
          <Camera size={18} aria-hidden /> Ambil atau pilih foto
        </label>
      ) : (
        <div className="flex items-center gap-3 rounded-[10px] border border-line bg-surface p-2">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Pratinjau foto nota" className="size-14 rounded-md object-cover" />
          )}
          <p className="flex-1 text-sm">
            {status === 'unggah' && (
              <span className="inline-flex items-center gap-1.5 text-muted">
                <Loader2 size={14} className="animate-spin" aria-hidden /> Mengunggah…
              </span>
            )}
            {status === 'siap' && <span className="font-medium text-masuk">Foto terunggah</span>}
            {status === 'galat' && <span className="font-medium text-keluar">Gagal mengunggah. Hapus lalu coba lagi.</span>}
          </p>
          <button type="button" onClick={hapus} className={kelasTombol('polos', 'min-h-11 px-3')} aria-label="Hapus foto">
            <Trash2 size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  )
}

/** Tombol hapus dua langkah: klik pertama meminta konfirmasi di tempat, tanpa dialog. */
export function TombolHapus({
  aksi,
  label = 'Hapus',
  konfirmasi = 'Yakin hapus?',
  kecil = false,
}: {
  aksi: () => Promise<unknown>
  label?: string
  konfirmasi?: string
  kecil?: boolean
}) {
  const [tanya, setTanya] = useState(false)
  const [jalan, setJalan] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const ukuran = kecil ? 'min-h-11 px-2.5 text-sm' : ''
  if (!tanya)
    return (
      <button type="button" className={kelasTombol('polos', `${ukuran} text-keluar hover:bg-keluar-soft`)} onClick={() => setTanya(true)}>
        <Trash2 size={15} aria-hidden />
        {!kecil && label}
        {kecil && <span className="sr-only">{label}</span>}
      </button>
    )
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="text-sm font-medium text-keluar">{galat ?? konfirmasi}</span>
      <button
        type="button"
        disabled={jalan}
        className={kelasTombol('bahaya', `min-h-11 px-3 text-sm`)}
        onClick={async () => {
          setJalan(true)
          const r = (await aksi()) as { ok?: boolean; pesan?: string } | undefined
          setJalan(false)
          if (r && r.ok === false) setGalat(r.pesan ?? 'Gagal menghapus.')
          else setTanya(false)
        }}
      >
        {jalan && <Loader2 size={14} className="animate-spin" aria-hidden />} Ya, hapus
      </button>
      <button
        type="button"
        className={kelasTombol('polos', 'min-h-11 px-3 text-sm')}
        onClick={() => {
          setTanya(false)
          setGalat(null)
        }}
      >
        Batal
      </button>
    </span>
  )
}
