'use client'

import { useActionState, useState, useTransition } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Field, Input, Select, Textarea, kelasTombol } from '@/components/ui'
import { InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import type { Hasil } from '@/lib/hasil'
import { gantiPassword, simpanHpp, simpanUsaha, tambahPengguna, ubahPengguna } from './actions'

type Usaha = Record<string, string | null>

type Gambar = { path: string | null; url: string | null }

/** Unggah gambar ke bucket "logo" (publik). Path baru baru tersimpan saat formulir disimpan. */
function PilihGambar({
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

export function FormUsaha({ u, logoUrl, ttdUrl }: { u: Usaha; logoUrl: string | null; ttdUrl: string | null }) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanUsaha, null)
  const [logo, setLogo] = useState<Gambar>({ path: u.logo_path, url: logoUrl })
  const ubahLogo = (g: Gambar) => setLogo(g.path ? g : { path: null, url: '/logo-relayone.png' })
  const [ttd, setTtd] = useState<Gambar>({ path: u.ttd_path, url: ttdUrl })

  const v = (k: string) => u[k] ?? ''
  return (
    <Formulir aksi={aksi} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="logo_path" value={logo.path ?? ''} />
      <input type="hidden" name="ttd_path" value={ttd.path ?? ''} />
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
      <Field label="Nama penanda tangan invoice" htmlFor="penandatangan" hint="Tampil di bawah tanda tangan, setelah “Hormat kami”.">
        <Input id="penandatangan" name="penandatangan" placeholder="mis. Akhmal Noer Shobah" defaultValue={v('penandatangan')} />
      </Field>
      <PilihGambar
        label="Tanda tangan"
        awalan="ttd"
        nilai={ttd}
        ubah={setTtd}
        kosong="Hapus tanda tangan"
        tinggi="h-20"
        catatan="Paling rapi pakai PNG berlatar transparan. Tersimpan setelah kamu menekan Simpan data usaha."
      />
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
