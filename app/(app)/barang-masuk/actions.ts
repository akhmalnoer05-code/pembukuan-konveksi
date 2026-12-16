'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sesi } from '@/lib/auth'
import { pesanGalat, type Hasil } from '@/lib/hasil'
import { angka, parseDesimal, parseRupiah } from '@/lib/format'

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

/** Ubah berat/jumlah dan harga satu baris bahan. Laba order yang memakai bahan ini ikut dihitung ulang. */
export async function ubahBahan(purchaseId: string, lotId: string, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const jumlah = parseDesimal(String(fd.get('jumlah_awal') ?? ''))
  const harga = parseRupiah(String(fd.get('harga') ?? ''))
  if (!jumlah || jumlah <= 0) return { ok: false, pesan: 'Isi berat atau jumlah, lebih dari 0.' }
  const { data: lot } = await supabase.from('v_stok').select('terpakai, satuan').eq('id', lotId).maybeSingle()
  if (!lot) return { ok: false, pesan: 'Bahan tidak ditemukan.' }
  if (jumlah < Number(lot.terpakai))
    return { ok: false, pesan: `Sudah terpakai ${angka(lot.terpakai)} ${lot.satuan} di order, jadi tidak bisa lebih kecil dari itu.` }
  const { data: diubah, error } = await supabase
    .from('material_lots')
    .update({
      jumlah_awal: jumlah,
      harga,
      warna: String(fd.get('warna') ?? '').trim() || null,
      label: String(fd.get('label') ?? '').trim() || null,
    })
    .eq('id', lotId)
    .select('id')
  if (error) return { ok: false, pesan: pesanGalat(error) }
  if (!diubah?.length) return { ok: false, pesan: 'Kamu tidak punya akses untuk mengubah bahan ini.' }
  revalidatePath(`/barang-masuk/${purchaseId}`)
  revalidatePath('/barang-masuk')
  revalidatePath('/stok')
  revalidatePath('/order', 'layout')
  revalidatePath('/laporan')
  revalidatePath('/')
  return { ok: true, pesan: 'Bahan diperbarui. Stok dan laba order yang memakainya ikut dihitung ulang.' }
}

const tanggalSah = (t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t))

export async function ubahTanggalPembelian(id: string, tgl: string): Promise<Hasil> {
  const { supabase } = await sesi()
  if (!tanggalSah(tgl)) return { ok: false, pesan: 'Tanggal tidak valid.' }
  const { data, error } = await supabase.from('purchases').update({ tgl }).eq('id', id).select('id')
  if (error) return { ok: false, pesan: pesanGalat(error) }
  if (!data?.length) return { ok: false, pesan: 'Kamu tidak punya akses untuk mengubah nota ini.' }
  revalidatePath(`/barang-masuk/${id}`)
  revalidatePath('/barang-masuk')
  revalidatePath('/stok')
  revalidatePath('/laporan')
  return { ok: true }
}
