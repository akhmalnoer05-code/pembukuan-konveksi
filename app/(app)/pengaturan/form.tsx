'use client'

import { useActionState, useCallback, useEffect, useState, useTransition } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Field, Input, Lencana, Select, Textarea, kelasTombol } from '@/components/ui'
import { InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import type { Hasil } from '@/lib/hasil'
import { hapusPenandatangan, jadikanBawaan, tambahPenandatangan, ubahPenandatangan } from './actions-penanda'
import { gantiPassword, resetTemplate, simpanHpp, simpanTemplate, simpanUsaha, tambahPengguna, ubahPengguna } from './actions'
import { KODE_ISIAN, pecahPoin, type TemplateDokumen } from '@/lib/template-dokumen'
import { EditorPoin } from '@/components/editor-poin'

type Usaha = Record<string, string | null>

type Gambar = { path: string | null; url: string | null }

/** Unggah gambar ke bucket "logo" (publik). Path baru baru tersimpan saat formulir disimpan. */
export function PilihGambar({
  label,
  awalan,
  nilai,
  ubah,
  kosong,
  tinggi,
  catatan,
}: {
  label: string
  awalan: string
  nilai: Gambar
  ubah: (g: Gambar) => void
  kosong: string
  tinggi: string
  catatan: string
}) {
  const [unggah, setUnggah] = useState<'diam' | 'jalan' | 'galat'>('diam')
  async function pilih(f?: File) {
    if (!f) return
    setUnggah('jalan')
    const ext = (f.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z]/g, '') || 'png'
    const path = `${awalan}-${Date.now()}.${ext}`
    const sb = createClient()
    const { error } = await sb.storage.from('logo').upload(path, f, { contentType: f.type, upsert: true })
    if (error) return setUnggah('galat')
    ubah({ path, url: sb.storage.from('logo').getPublicUrl(path).data.publicUrl })
    setUnggah('diam')
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        {nilai.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={nilai.url} alt={label} className={`${tinggi} w-auto max-w-48 rounded-md bg-surface object-contain p-1 ring-1 ring-line`} />
        ) : (
          <span className={`flex ${tinggi} w-24 items-center justify-center rounded-md bg-ground text-xs text-muted ring-1 ring-line`}>Belum ada</span>
        )}
        <label className={kelasTombol('kedua')}>
          {unggah === 'jalan' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Upload size={16} aria-hidden />}
          Pilih gambar
          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => pilih(e.target.files?.[0])} />
        </label>
        {nilai.path && (
          <button type="button" className={kelasTombol('polos')} onClick={() => ubah({ path: null, url: null })}>
            {kosong}
          </button>
        )}
      </div>
      {unggah === 'galat' && <p className="text-xs font-medium text-keluar">Gagal mengunggah gambar. Coba gambar lain.</p>}
      <p className="text-xs text-muted">{catatan}</p>
    </div>
  )
}

export function FormUsaha({ u, logoUrl }: { u: Usaha; logoUrl: string | null }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanUsaha, null)
  const [logo, setLogo] = useState<Gambar>({ path: u.logo_path, url: logoUrl })
  const ubahLogo = (g: Gambar) => setLogo(g.path ? g : { path: null, url: '/logo-relayone.png' })

  const v = (k: string) => u[k] ?? ''
  return (
    <Formulir aksi={aksi} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="logo_path" value={logo.path ?? ''} />
      <Field label="Nama usaha" htmlFor="nama_usaha" className="sm:col-span-2">
        <Input id="nama_usaha" name="nama_usaha" required defaultValue={v('nama_usaha')} />
      </Field>
      <Field label="Alamat" htmlFor="alamat" className="sm:col-span-2">
        <Textarea id="alamat" name="alamat" defaultValue={v('alamat')} />
      </Field>
      <Field label="No. WhatsApp usaha" htmlFor="no_wa">
        <Input id="no_wa" name="no_wa" inputMode="tel" defaultValue={v('no_wa')} />
      </Field>
      <Field label="Email usaha" htmlFor="email">
        <Input id="email" name="email" type="email" defaultValue={v('email')} />
      </Field>
      <Field label="Bank" htmlFor="bank">
        <Input id="bank" name="bank" placeholder="mis. BCA" defaultValue={v('bank')} />
      </Field>
      <Field label="No. rekening" htmlFor="no_rekening">
        <Input id="no_rekening" name="no_rekening" inputMode="numeric" defaultValue={v('no_rekening')} />
      </Field>
      <Field label="Atas nama" htmlFor="atas_nama">
        <Input id="atas_nama" name="atas_nama" defaultValue={v('atas_nama')} />
      </Field>
      <Field label="Catatan di bawah invoice" htmlFor="catatan_invoice">
        <Input id="catatan_invoice" name="catatan_invoice" defaultValue={v('catatan_invoice')} />
      </Field>
      <div className="sm:col-span-2">
        <PilihGambar
          label="Logo (tampil di invoice)"
          awalan="logo"
          nilai={logo}
          ubah={ubahLogo}
          kosong="Pakai logo bawaan"
          tinggi="h-16"
          catatan="Kalau tidak diunggah, invoice dan faktur memakai logo RelayOne bawaan. Logo baru tersimpan setelah kamu menekan Simpan data usaha."
        />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <PesanHasil hasil={hasil} />
        <TombolKirim className="sm:self-start">Simpan data usaha</TombolKirim>
      </div>
    </Formulir>
  )
}

export function FormHpp({ u }: { u: Record<string, unknown> }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanHpp, null)
  const n = (k: string) => (u[k] == null ? null : Number(u[k]))
  return (
    <Formulir aksi={aksi} className="grid gap-4 sm:grid-cols-3">
      <p className="text-sm text-muted sm:col-span-3">
        Biaya bikin 1 kaos: kain + rib + jahit. Angka ini otomatis terisi di setiap item order baru sesuai lengannya, dan masih bisa diubah per
        order. Kalau harga kain naik, cukup ganti di sini. Order yang sudah ada tidak ikut berubah.
      </p>
      <Field label="Lengan pendek" htmlFor="hpp_pendek">
        <InputRupiah id="hpp_pendek" name="hpp_pendek" defaultValue={n('hpp_pendek')} />
      </Field>
      <Field label="Lengan panjang" htmlFor="hpp_panjang">
        <InputRupiah id="hpp_panjang" name="hpp_panjang" defaultValue={n('hpp_panjang')} />
      </Field>
      <Field label="Tanpa lengan" htmlFor="hpp_tanpa">
        <InputRupiah id="hpp_tanpa" name="hpp_tanpa" defaultValue={n('hpp_tanpa')} />
      </Field>
      <div className="flex flex-col gap-2 sm:col-span-3">
        <PesanHasil hasil={hasil} />
        <TombolKirim className="sm:self-start">Simpan HPP standar</TombolKirim>
      </div>
    </Formulir>
  )
}

export function BarisPengguna({ p, saya }: { p: { id: string; nama: string; email: string | null; peran: string; aktif: boolean }; saya: boolean }) {
  const [jalan, mulai] = useTransition()
  const [galat, setGalat] = useState<string | null>(null)
  const ubah = (patch: { peran?: 'pemilik' | 'staf'; aktif?: boolean }) =>
    mulai(async () => {
      const r = await ubahPengguna(p.id, patch)
      setGalat(r && !r.ok ? r.pesan : null)
    })
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-medium">
          {p.nama || p.email} {saya && <span className="text-sm text-muted">(kamu)</span>}
        </p>
        <p className="truncate text-sm text-muted">{p.email}</p>
        {galat && <p className="text-xs font-medium text-keluar">{galat}</p>}
      </div>
      <div className="flex items-center gap-2">
        {jalan && <Loader2 size={16} className="animate-spin text-muted" aria-hidden />}
        <Select aria-label={`Peran ${p.nama}`} value={p.peran} disabled={jalan} className="w-32" onChange={(e) => ubah({ peran: e.target.value as 'pemilik' | 'staf' })}>
          <option value="pemilik">Pemilik</option>
          <option value="staf">Staf</option>
        </Select>
        <button type="button" disabled={jalan} className={kelasTombol(p.aktif ? 'polos' : 'kedua', 'min-h-11 px-3 text-sm')} onClick={() => ubah({ aktif: !p.aktif })}>
          {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
        </button>
      </div>
    </li>
  )
}

export function FormTambahPengguna({ siap }: { siap: boolean }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(tambahPengguna, null)
  return (
    <Formulir aksi={aksi} className="grid gap-3 sm:grid-cols-3 sm:items-end">
      <Field label="Nama" htmlFor="pg-nama">
        <Input id="pg-nama" name="nama" required />
      </Field>
      <Field label="Email" htmlFor="pg-email">
        <Input id="pg-email" name="email" type="email" required autoComplete="off" />
      </Field>
      <Field label="Password awal" htmlFor="pg-pass" hint="Minimal 8 karakter.">
        <Input id="pg-pass" name="password" type="text" required minLength={8} autoComplete="new-password" />
      </Field>
      <div className="flex flex-col gap-2 sm:col-span-3">
        {!siap && (
          <p className="text-sm text-waspada">
            Fitur ini butuh SUPABASE_SERVICE_ROLE_KEY di Vercel. Tanpa itu, buat akun lewat Supabase &gt; Authentication &gt; Add user.
          </p>
        )}
        <PesanHasil hasil={hasil} />
        <TombolKirim className="sm:self-start" disabled={!siap}>
          Buat akun staf
        </TombolKirim>
      </div>
    </Formulir>
  )
}

export function FormPassword() {
  const [hasil, aksi] = useActionState<Hasil, FormData>(gantiPassword, null)
  return (
    <Formulir aksi={aksi} className="grid gap-3 sm:grid-cols-2 sm:items-end">
      <Field label="Password baru" htmlFor="pw">
        <Input id="pw" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <Field label="Ulangi password baru" htmlFor="pw2">
        <Input id="pw2" name="ulang" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <PesanHasil hasil={hasil} />
        <TombolKirim varian="kedua" className="sm:self-start">
          Ganti password
        </TombolKirim>
      </div>
    </Formulir>
  )
}

export function FormTemplate({ t }: { t: TemplateDokumen }) {
  const router = useRouter()
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanTemplate, null)
  const [kunci, setKunci] = useState(0)
  const [reset, setReset] = useState<Hasil>(null)
  const [jalan, mulai] = useTransition()
  return (
    <div className="flex flex-col gap-4">
      <Formulir key={`${kunci}-${JSON.stringify(t)}`} aksi={aksi} className="grid gap-4 sm:grid-cols-2">
        <p className="text-sm text-muted sm:col-span-2">
          Ubah teks invoice dan faktur sesukamu. Kotak yang dikosongkan kembali memakai teks bawaan. Angka seperti total dan sisa pembayaran tetap
          terisi otomatis lewat kode isian di bawah. Tulis <code className="rounded bg-ground px-1">**teks**</code> untuk tebal dan{' '}
          <code className="rounded bg-ground px-1">*teks*</code> untuk miring.
        </p>
        <Field label="Judul invoice" htmlFor="invoice_judul">
          <Input id="invoice_judul" name="invoice_judul" defaultValue={t.invoice_judul} />
        </Field>
        <Field label="Salam di atas tanda tangan invoice" htmlFor="invoice_salam">
          <Input id="invoice_salam" name="invoice_salam" defaultValue={t.invoice_salam} />
        </Field>
        <Field label="Slogan di bawah invoice & faktur" htmlFor="slogan" className="sm:col-span-2">
          <Input id="slogan" name="slogan" defaultValue={t.slogan} />
        </Field>
        <Field label="Judul faktur" htmlFor="faktur_judul" className="sm:col-span-2">
          <Input id="faktur_judul" name="faktur_judul" defaultValue={t.faktur_judul} />
        </Field>
        <Field label="Kalimat pembuka faktur" htmlFor="faktur_pembuka" className="sm:col-span-2">
          <Input id="faktur_pembuka" name="faktur_pembuka" defaultValue={t.faktur_pembuka} />
        </Field>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">Poin kesepakatan faktur</span>
          <span className="text-xs text-muted">Klik kotaknya untuk mengubah. Rincian barang tampil di bawah poin pertama. Jangan lupa tekan Simpan template.</span>
          <EditorPoin name="faktur_poin" awal={pecahPoin(t.faktur_poin)} />
        </div>
        <Field label="Kalimat penutup faktur" htmlFor="faktur_penutup" className="sm:col-span-2">
          <Textarea id="faktur_penutup" name="faktur_penutup" rows={3} defaultValue={t.faktur_penutup} />
        </Field>
        <Field label="Keterangan di bawah nama customer" htmlFor="faktur_label_pembeli">
          <Input id="faktur_label_pembeli" name="faktur_label_pembeli" defaultValue={t.faktur_label_pembeli} />
        </Field>
        <label className="flex min-h-11 items-center gap-2 self-end text-sm font-medium">
          <input type="checkbox" name="faktur_meterai" defaultChecked={t.faktur_meterai} className="size-4 accent-indigo" />
          Tampilkan kotak meterai di faktur
        </label>
        <details className="rounded-[12px] bg-ground/70 p-3 text-sm sm:col-span-2">
          <summary className="cursor-pointer font-semibold">Kode isian otomatis</summary>
          <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr]">
            {KODE_ISIAN.map((k) => (
              <div key={k.kode} className="contents">
                <dt>
                  <code className="rounded bg-surface px-1">{k.kode}</code>
                </dt>
                <dd className="text-muted">{k.arti}</dd>
              </div>
            ))}
          </dl>
        </details>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <PesanHasil hasil={hasil} />
          <PesanHasil hasil={reset} />
          <div className="flex flex-wrap gap-2">
            <TombolKirim>Simpan template</TombolKirim>
            <button
              type="button"
              disabled={jalan}
              className={kelasTombol('polos')}
              onClick={() => {
                if (!confirm('Kembalikan semua teks invoice dan faktur ke bawaan?')) return
                mulai(async () => {
                  const r = await resetTemplate()
                  setReset(r)
                  if (r?.ok) {
                    setKunci((k) => k + 1)
                    router.refresh()
                  }
                })
              }}
            >
              Kembalikan ke bawaan
            </button>
          </div>
        </div>
      </Formulir>
    </div>
  )
}

type Penanda = { id: string; nama: string; jabatan: string | null; ttd_path: string | null; ttdUrl: string | null }

function FormPenanda({ awal, aksi, label, selesai }: { awal?: Penanda; aksi: (prev: Hasil, fd: FormData) => Promise<Hasil>; label: string; selesai?: () => void }) {
  const [hasil, kirim] = useActionState<Hasil, FormData>(aksi, null)
  const [ttd, setTtd] = useState<Gambar>({ path: awal?.ttd_path ?? null, url: awal?.ttdUrl ?? null })
  const [kunci, setKunci] = useState(0)
  useEffect(() => {
    if (!hasil?.ok) return
    if (selesai) selesai()
    else {
      setTtd({ path: null, url: null })
      setKunci((k) => k + 1)
    }
  }, [hasil, selesai])
  return (
    <Formulir key={kunci} aksi={kirim} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="ttd_path" value={ttd.path ?? ''} />
      <Field label="Nama" htmlFor={`pn-nama-${awal?.id ?? 'baru'}`}>
        <Input id={`pn-nama-${awal?.id ?? 'baru'}`} name="nama" required defaultValue={awal?.nama} placeholder="mis. Sigit Abdulrohman" />
      </Field>
      <Field label="Jabatan (opsional)" htmlFor={`pn-jab-${awal?.id ?? 'baru'}`}>
        <Input id={`pn-jab-${awal?.id ?? 'baru'}`} name="jabatan" defaultValue={awal?.jabatan ?? ''} placeholder="mis. Admin keuangan" />
      </Field>
      <div className="sm:col-span-2">
        <PilihGambar
          label="Tanda tangan"
          awalan="ttd"
          nilai={ttd}
          ubah={setTtd}
          kosong="Hapus tanda tangan"
          tinggi="h-16"
          catatan="Paling rapi foto tanda tangan di kertas putih atau PNG berlatar transparan."
        />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <PesanHasil hasil={hasil} />
        <div className="flex flex-wrap gap-2">
          <TombolKirim>{label}</TombolKirim>
          {selesai && (
            <button type="button" className={kelasTombol('polos')} onClick={selesai}>
              Batal
            </button>
          )}
        </div>
      </div>
    </Formulir>
  )
}

export function DaftarPenanda({ daftar, bawaan }: { daftar: Penanda[]; bawaan: string | null }) {
  const [ubah, setUbah] = useState<string | null>(null)
  const [jalan, mulai] = useTransition()
  const [pesan, setPesan] = useState<Hasil>(null)
  const tutup = useCallback(() => setUbah(null), [])
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Simpan sekali, lalu di setiap order tinggal pilih siapa yang tanda tangan di invoice dan faktur. Yang ditandai{' '}
        <span className="font-semibold text-ink">Bawaan</span> dipakai kalau order belum dipilihkan.
      </p>
      {daftar.length > 0 && (
        <ul className="divide-y divide-line rounded-[12px] ring-1 ring-line">
          {daftar.map((p) => (
            <li key={p.id} className="p-3">
              {ubah === p.id ? (
                <FormPenanda awal={p} aksi={ubahPenandatangan.bind(null, p.id)} label="Simpan" selesai={tutup} />
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  {p.ttdUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.ttdUrl} alt={`Tanda tangan ${p.nama}`} className="h-12 w-20 rounded-md bg-white object-contain ring-1 ring-line" />
                  ) : (
                    <span className="flex h-12 w-20 items-center justify-center rounded-md bg-ground text-center text-[0.6875rem] leading-tight text-muted ring-1 ring-line">
                      Belum ada TTD
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {p.nama}
                      {bawaan === p.id && <Lencana nada="masuk">Bawaan</Lencana>}
                    </p>
                    {p.jabatan && <p className="text-sm text-muted">{p.jabatan}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {bawaan !== p.id && (
                      <button
                        type="button"
                        disabled={jalan}
                        className={kelasTombol('polos', 'min-h-11 px-3 text-sm')}
                        onClick={() => mulai(async () => setPesan(await jadikanBawaan(p.id)))}
                      >
                        Jadikan bawaan
                      </button>
                    )}
                    <button type="button" className={kelasTombol('polos', 'min-h-11 px-3 text-sm')} onClick={() => setUbah(p.id)}>
                      Ubah
                    </button>
                    <button
                      type="button"
                      disabled={jalan}
                      className={kelasTombol('polos', 'min-h-11 px-3 text-sm text-keluar')}
                      onClick={() => {
                        if (!confirm(`Hapus ${p.nama} dari daftar penanda tangan? Order yang memakai nama ini kembali ke bawaan.`)) return
                        mulai(async () => setPesan(await hapusPenandatangan(p.id)))
                      }}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <PesanHasil hasil={pesan} />
      <details className="rounded-[12px] bg-ground/70 p-3" open={daftar.length === 0}>
        <summary className="cursor-pointer font-semibold">Tambah penanda tangan</summary>
        <div className="mt-3">
          <FormPenanda aksi={tambahPenandatangan} label="Tambah" />
        </div>
      </details>
    </div>
  )
}
