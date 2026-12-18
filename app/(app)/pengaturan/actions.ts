'use server'

import { revalidatePath } from 'next/cache'
import { sesi, wajibPemilik } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { pesanGalat, type Hasil } from '@/lib/hasil'
import { parseRupiah } from '@/lib/format'
import { TEMPLATE_BAWAAN, type TemplateDokumen } from '@/lib/template-dokumen'

const KOLOM = ['nama_usaha', 'alamat', 'no_wa', 'email', 'bank', 'no_rekening', 'atas_nama', 'catatan_invoice', 'logo_path'] as const

export async function simpanUsaha(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const row: Record<string, string | null> = {}
  for (const k of KOLOM) {
    if (!fd.has(k)) continue
    row[k] = String(fd.get(k) ?? '').trim() || null
  }
  if (!row.nama_usaha) return { ok: false, pesan: 'Nama usaha wajib diisi.' }
  const { error } = await supabase.from('pengaturan').update(row).eq('id', 1)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/', 'layout')
  return { ok: true, pesan: 'Data usaha disimpan. Invoice memakai data ini.' }
}

export async function simpanHpp(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const n = (k: string) => parseRupiah(String(fd.get(k) ?? '')) || null
  const { error } = await supabase
    .from('pengaturan')
    .update({ hpp_pendek: n('hpp_pendek'), hpp_panjang: n('hpp_panjang'), hpp_tanpa: n('hpp_tanpa') })
    .eq('id', 1)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/pengaturan')
  revalidatePath('/order', 'layout')
  return { ok: true, pesan: 'HPP standar disimpan. Order baru otomatis memakai angka ini; order lama tidak berubah.' }
}

export async function ubahPengguna(id: string, patch: { peran?: 'pemilik' | 'staf'; aktif?: boolean }): Promise<Hasil> {
  const { supabase, user } = await wajibPemilik()
  if (id === user.id && (patch.aktif === false || patch.peran === 'staf')) {
    const { count } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('peran', 'pemilik').eq('aktif', true)
    if ((count ?? 0) <= 1) return { ok: false, pesan: 'Kamu satu-satunya pemilik. Jadikan orang lain pemilik dulu.' }
  }
  const { error } = await supabase.from('profiles').update(patch).eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/pengaturan')
  return { ok: true }
}

export async function tambahPengguna(_: Hasil, fd: FormData): Promise<Hasil> {
  await wajibPemilik()
  const admin = createAdminClient()
  if (!admin) return { ok: false, pesan: 'Isi SUPABASE_SERVICE_ROLE_KEY di Vercel dulu, atau buat akun lewat Supabase > Authentication > Add user.' }
  const email = String(fd.get('email') ?? '').trim().toLowerCase()
  const nama = String(fd.get('nama') ?? '').trim()
  const password = String(fd.get('password') ?? '')
  if (!email || !nama) return { ok: false, pesan: 'Isi nama dan email.' }
  if (password.length < 8) return { ok: false, pesan: 'Password minimal 8 karakter.' }
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { nama } })
  if (error) {
    if (/already|registered|exists/i.test(error.message)) return { ok: false, pesan: 'Email itu sudah punya akun.' }
    return { ok: false, pesan: error.message }
  }
  revalidatePath('/pengaturan')
  return { ok: true, pesan: `Akun ${nama} dibuat sebagai staf. Berikan email dan password-nya untuk masuk.` }
}

export async function gantiPassword(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const a = String(fd.get('password') ?? '')
  const b = String(fd.get('ulang') ?? '')
  if (a.length < 8) return { ok: false, pesan: 'Password minimal 8 karakter.' }
  if (a !== b) return { ok: false, pesan: 'Kedua password tidak sama.' }
  const { error } = await supabase.auth.updateUser({ password: a })
  if (error) return { ok: false, pesan: 'Gagal mengganti password. Coba keluar lalu masuk lagi.' }
  return { ok: true, pesan: 'Password diganti.' }
}

export async function ubahNamaSaya(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase, user, pemilik } = await sesi()
  const nama = String(fd.get('nama') ?? '').trim()
  if (!nama) return { ok: false, pesan: 'Nama wajib diisi.' }
  if (!pemilik) return { ok: false, pesan: 'Minta pemilik untuk mengubah namamu.' }
  const { error } = await supabase.from('profiles').update({ nama }).eq('id', user.id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/', 'layout')
  return { ok: true, pesan: 'Nama disimpan.' }
}

export async function simpanTemplate(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const simpan: Record<string, string | boolean> = {}
  for (const k of Object.keys(TEMPLATE_BAWAAN) as (keyof TemplateDokumen)[]) {
    if (k === 'faktur_meterai') {
      const v = fd.get(k) === 'on'
      if (v !== TEMPLATE_BAWAAN.faktur_meterai) simpan[k] = v
      continue
    }
    const v = String(fd.get(k) ?? '').replace(/\r\n/g, '\n').trim()
    // simpan hanya yang berbeda dari bawaan, supaya perbaikan teks bawaan tetap ikut
    if (v && v !== TEMPLATE_BAWAAN[k]) simpan[k] = v
  }
  const { error } = await supabase.from('pengaturan').update({ template_dokumen: simpan }).eq('id', 1)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/', 'layout')
  return { ok: true, pesan: 'Template disimpan. Invoice dan faktur langsung memakai teks baru.' }
}

export async function resetTemplate(): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const { error } = await supabase.from('pengaturan').update({ template_dokumen: {} }).eq('id', 1)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/', 'layout')
  return { ok: true, pesan: 'Template dikembalikan ke bawaan.' }
}
