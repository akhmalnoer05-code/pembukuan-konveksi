'use server'

import { revalidatePath } from 'next/cache'
import { wajibPemilik } from '@/lib/auth'
import { parseRupiah } from '@/lib/format'
import { pesanGalat, type Hasil } from '@/lib/hasil'
import { KATEGORI_MODAL } from '@/lib/konstanta'

export async function catatModal(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const nominal = parseRupiah(String(fd.get('nominal') ?? ''))
  const nama = String(fd.get('nama') ?? '').trim()
  const kategori = String(fd.get('kategori') ?? '')
  if (!nominal) return { ok: false, pesan: 'Isi nominal.' }
  if (!nama) return { ok: false, pesan: 'Isi untuk apa uangnya, mis. Meja potong kain.' }
  if (!KATEGORI_MODAL.some((k) => k.value === kategori)) return { ok: false, pesan: 'Pilih kategori.' }
  const { error } = await supabase.from('modal_usaha').insert({
    nominal,
    nama,
    kategori,
    tgl: String(fd.get('tgl') || '') || undefined,
    catatan: String(fd.get('catatan') ?? '').trim() || null,
    foto_nota: String(fd.get('foto_nota') ?? '') || null,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/modal')
  revalidatePath('/laporan')
  return { ok: true, pesan: `${nama} dicatat sebagai modal usaha.` }
}

export async function hapusModal(id: string): Promise<Hasil> {
  const { supabase } = await wajibPemilik()
  const { error } = await supabase.from('modal_usaha').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/modal')
  revalidatePath('/laporan')
  return { ok: true }
}
