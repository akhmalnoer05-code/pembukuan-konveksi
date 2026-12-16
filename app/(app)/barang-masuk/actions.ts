'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sesi } from '@/lib/auth'
import { pesanGalat, type Hasil } from '@/lib/hasil'

export async function simpanPembelian(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(String(fd.get('payload') ?? '{}'))
  } catch {
    return { ok: false, pesan: 'Data formulir tidak terbaca. Muat ulang halaman lalu coba lagi.' }
  }
  payload.foto_nota = String(fd.get('foto_nota') ?? '') || null
  const { data, error } = await supabase.rpc('simpan_pembelian', { payload })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/barang-masuk')
  revalidatePath('/stok')
  const order = String(fd.get('kembali_order') ?? '')
  if (/^[0-9a-f-]{36}$/i.test(order)) {
    revalidatePath(`/order/${order}`)
    redirect(`/order/${order}?tab=bahan&baru=1`)
  }
  redirect(`/barang-masuk/${data}`)
}

export async function ubahStatusBayar(id: string, status: 'lunas' | 'belum_lunas'): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('purchases').update({ status_bayar: status }).eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/barang-masuk/${id}`)
  revalidatePath('/barang-masuk')
  return { ok: true }
}

export async function hapusPembelian(id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('purchases').delete().eq('id', id)
  if (error) {
    if (/foreign key|material_usages/i.test(error.message))
      return { ok: false, pesan: 'Sebagian bahan dari nota ini sudah dipakai order. Hapus pemakaiannya dulu.' }
    return { ok: false, pesan: pesanGalat(error) }
  }
  revalidatePath('/barang-masuk')
  revalidatePath('/stok')
  redirect('/barang-masuk')
}
