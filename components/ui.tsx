import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { labelStatus } from '@/lib/konstanta'
import { rupiah } from '@/lib/format'

type Varian = 'utama' | 'kedua' | 'polos' | 'bahaya'

const tombolDasar =
  'inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-[10px] text-[0.9375rem] font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-150 ease-out disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer select-none'

const tombolVarian: Record<Varian, string> = {
  utama: 'bg-indigo text-white hover:bg-indigo-deep active:bg-indigo-deep',
  kedua: 'bg-surface text-ink border border-line-strong hover:border-faint hover:bg-ground',
  polos: 'text-indigo hover:bg-indigo-soft',
  bahaya: 'bg-surface text-keluar border border-keluar/40 hover:bg-keluar-soft',
}

export function kelasTombol(varian: Varian = 'utama', extra = '') {
  return `${tombolDasar} ${tombolVarian[varian]} ${extra}`
}

export function Tombol({ varian = 'utama', className = '', ...props }: ComponentProps<'button'> & { varian?: Varian }) {
  return <button className={kelasTombol(varian, className)} {...props} />
}

export function TombolLink({
  varian = 'utama',
  className = '',
  ...props
}: ComponentProps<typeof Link> & { varian?: Varian }) {
  return <Link className={kelasTombol(varian, className)} {...props} />
}

export function Judul({
  judul,
  sub,
  kembali,
  aksi,
}: {
  judul: ReactNode
  sub?: ReactNode
  kembali?: string
  aksi?: ReactNode
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        {kembali && (
          <Link
            href={kembali}
            className="mb-2 -ml-1 inline-flex min-h-11 items-center gap-1 rounded-md px-1 text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft size={16} aria-hidden /> Kembali
          </Link>
        )}
        <h1 className="text-2xl font-bold tracking-[-0.015em] text-balance">{judul}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {aksi && <div className="flex flex-wrap gap-2">{aksi}</div>}
    </header>
  )
}

export function Bagian({
  judul,
  aksi,
  children,
  className = '',
}: {
  judul: ReactNode
  aksi?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`panel p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{judul}</h2>
        {aksi}
      </div>
      {children}
    </section>
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  galat,
  children,
  className = '',
}: {
  label: ReactNode
  htmlFor?: string
  hint?: ReactNode
  galat?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && !galat && <p className="text-xs text-muted">{hint}</p>}
      {galat && <p className="text-xs font-medium text-keluar">{galat}</p>}
    </div>
  )
}

export function Input(props: ComponentProps<'input'>) {
  return <input {...props} className={`field-input ${props.className ?? ''}`} />
}

export function Select(props: ComponentProps<'select'>) {
  return <select {...props} className={`field-input ${props.className ?? ''}`} />
}

export function Textarea(props: ComponentProps<'textarea'>) {
  return <textarea rows={2} {...props} className={`field-input ${props.className ?? ''}`} />
}

const warnaStatus: Record<string, string> = {
  draft: 'bg-panel text-muted',
  produksi: 'bg-indigo-soft text-indigo-deep',
  siap_kirim: 'bg-waspada-soft text-waspada',
  dikirim: 'bg-indigo-soft text-indigo-deep',
  selesai: 'bg-masuk-soft text-masuk',
  batal: 'bg-keluar-soft text-keluar',
}

export function StatusOrder({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${warnaStatus[status] ?? 'bg-panel'}`}>
      {labelStatus(status)}
    </span>
  )
}

export function Lencana({ nada = 'netral', children }: { nada?: 'netral' | 'masuk' | 'keluar' | 'waspada'; children: ReactNode }) {
  const k = {
    netral: 'bg-panel text-muted',
    masuk: 'bg-masuk-soft text-masuk',
    keluar: 'bg-keluar-soft text-keluar',
    waspada: 'bg-waspada-soft text-waspada',
  }[nada]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${k}`}>{children}</span>
}

/** Nominal dengan nada warna: masuk (hijau), keluar (merah bata), atau netral. */
export function Uang({
  nilai,
  nada = 'netral',
  tanda = false,
  className = '',
}: {
  nilai: number | string | null | undefined
  nada?: 'netral' | 'masuk' | 'keluar' | 'otomatis'
  tanda?: boolean
  className?: string
}) {
  const v = Number(nilai ?? 0)
  const n = nada === 'otomatis' ? (v < 0 ? 'keluar' : v > 0 ? 'masuk' : 'netral') : nada
  const warna = n === 'masuk' ? 'text-masuk' : n === 'keluar' ? 'text-keluar' : ''
  const prefix = tanda && v > 0 ? '+' : ''
  return <span className={`angka whitespace-nowrap ${warna} ${className}`}>{prefix + rupiah(v)}</span>
}

export function Kosong({ judul, isi, aksi }: { judul: string; isi?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line-strong bg-surface/60 px-5 py-8 text-center">
      <p className="font-semibold">{judul}</p>
      {isi && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{isi}</p>}
      {aksi && <div className="mt-4 flex justify-center">{aksi}</div>}
    </div>
  )
}

export function Tab({ items, aktif }: { items: { href: string; label: string; kunci: string }[]; aktif: string }) {
  return (
    <nav aria-label="Bagian" className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-[12px] bg-panel p-1">
        {items.map((t) => {
          const on = t.kunci === aktif
          return (
            <li key={t.kunci}>
              <Link
                href={t.href}
                scroll={false}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-11 items-center rounded-[9px] px-3.5 text-sm font-semibold transition-colors duration-150 ${
                  on ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(22_26_43/0.12)]' : 'text-muted hover:text-ink'
                }`}
              >
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Baris ringkasan angka: label di atas, nilai di bawah. Dipakai di dashboard & detail order. */
export function Ringkas({ items }: { items: { label: string; nilai: ReactNode; ket?: ReactNode }[] }) {
  return (
    <dl
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line ${
        items.length >= 4 ? 'sm:grid-cols-4' : items.length === 3 ? 'sm:grid-cols-3' : ''
      }`}
    >
      {items.map((it) => (
        <div key={it.label} className="bg-surface px-4 py-3.5 sm:px-5">
          <dt className="text-sm text-muted">{it.label}</dt>
          <dd className="mt-0.5 text-lg font-bold">{it.nilai}</dd>
          {it.ket && <dd className="text-xs text-muted">{it.ket}</dd>}
        </div>
      ))}
    </dl>
  )
}
