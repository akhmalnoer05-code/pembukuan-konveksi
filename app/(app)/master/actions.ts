'use server'

import { revalidatePath } from 'next/cache'
import { sesi } from '@/lib/auth'
import { pesanGalat, type Hasil } from '@/lib/hasil'

const TABEL = {
  customer: { tabel: 'customers', kolom: ['nama', 'kota', 'no_wa', 'alamat'] },
  supplier: { tabel: 'suppliers', kolom: ['nama', 'jenis', 'kontak', 'catatan'] },
  kategori: { tabel: 'kategori_pengeluaran', kolom: ['nama', 'urutan'] },
} as const

type Jenis = keyof typeof TABEL

function ambil(jenis: Jenis, fd: FormData) {
  const row: Record<string, string | number | null> = {}
  for (const k of TABEL[jenis].kolom) {
    const v = String(fd.get(k) ?? '').trim()
    row[k] = k === 'urutan' ? Number(v || 100) : v || null
  }
  return row
}

export async function simpanMaster(jenis: Jenis, id: string | null, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const row = ambil(jenis, fd)
  if (!row.nama) return { ok: false, pesan: 'Nama wajib diisi.' }
  const t = supabase.from(TABEL[jenis].tabel)
  const { error } = id ? await t.update(row as never).eq('id', id) : await t.insert(row as never)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/master')
  return { ok: true, pesan: id ? 'Perubahan disimpan.' : `${row.nama} ditambahkan.` }
}

export async function hapusMaster(jenis: Jenis, id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from(TABEL[jenis].tabel).delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/master')
  return { ok: true }
}
