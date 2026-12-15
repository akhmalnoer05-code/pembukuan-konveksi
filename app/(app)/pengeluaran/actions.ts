'use server'

import { revalidatePath } from 'next/cache'
import { sesi } from '@/lib/auth'
import { parseRupiah } from '@/lib/format'
import { pesanGalat, type Hasil } from '@/lib/hasil'

export async function catatPengeluaran(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const nominal = parseRupiah(String(fd.get('nominal') ?? ''))
  const order_id = String(fd.get('order_id') ?? '')
  const kategori_id = String(fd.get('kategori_id') ?? '')
  if (!nominal) return { ok: false, pesan: 'Isi nominal pengeluaran.' }
  if (!kategori_id) return { ok: false, pesan: 'Pilih kategori.' }
  if (!order_id) return { ok: false, pesan: 'Pilih order. Setiap pengeluaran harus masuk ke satu order.' }
  const { error } = await supabase.from('expenses').insert({
    nominal,
    order_id,
    kategori_id,
    tgl: String(fd.get('tgl') || '') || undefined,
    catatan: String(fd.get('catatan') ?? '').trim() || null,
    foto_nota: String(fd.get('foto_nota') ?? '') || null,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/pengeluaran')
  revalidatePath(`/order/${order_id}`)
  revalidatePath('/')
  return { ok: true, pesan: 'Pengeluaran dicatat.', id: order_id }
}

export async function hapusPengeluaran(id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/pengeluaran')
  revalidatePath('/')
  return { ok: true }
}
