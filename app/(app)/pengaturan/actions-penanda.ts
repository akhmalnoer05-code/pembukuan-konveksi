'use server'

import { revalidatePath } from 'next/cache'
import { wajibPemilik } from '@/lib/auth'
import { pesanGalat, type Hasil } from '@/lib/hasil'

function ambil(fd: FormData) {
  return {
    nama: String(fd.get('nama') ?? '').trim(),
    jabatan: String(fd.get('jabatan') ?? '').trim() || null,
    ttd_path: String(fd.get('ttd_path') ?? '').trim() || null,
  }
}

function segarkan() {
  revalidatePath('/pengaturan')
  revalidatePath('/order', 'layout')
  revalidatePath('/i', 'layout')
}

export async function tambahPenandatangan(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const isi = ambil(fd)
  if (!isi.nama) return { ok: false, pesan: 'Isi nama penanda tangan.' }
  const { data, error } = await supabase.from('penandatangan').insert(isi).select('id').single()
  if (error) return { ok: false, pesan: pesanGalat(error) }
  // penanda tangan pertama otomatis jadi bawaan
  await supabase.from('pengaturan').update({ penandatangan_default: data.id }).eq('id', 1).is('penandatangan_default', null)
  segarkan()
  return { ok: true, pesan: `${isi.nama} ditambahkan.` }
}

export async function ubahPenandatangan(id: string, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const isi = ambil(fd)
  if (!isi.nama) return { ok: false, pesan: 'Isi nama penanda tangan.' }
  const { error } = await supabase.from('penandatangan').update(isi).eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  segarkan()
  return { ok: true, pesan: 'Disimpan.' }
}

export async function hapusPenandatangan(id: string): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const { error } = await supabase.from('penandatangan').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  segarkan()
  return { ok: true, pesan: 'Penanda tangan dihapus.' }
}

export async function jadikanBawaan(id: string): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const { error } = await supabase.from('pengaturan').update({ penandatangan_default: id }).eq('id', 1)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  segarkan()
  return { ok: true, pesan: 'Penanda tangan bawaan diganti.' }
}
