'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sesi } from '@/lib/auth'
import { parseDesimal, parseRupiah } from '@/lib/format'
import { pesanGalat, type Hasil } from '@/lib/hasil'

export async function simpanOrder(_: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase, pemilik } = await sesi()
  if (!pemilik) return { ok: false, pesan: 'Hanya pemilik yang bisa membuat atau mengubah order.' }
  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(String(fd.get('payload') ?? '{}'))
  } catch {
    return { ok: false, pesan: 'Data formulir tidak terbaca. Muat ulang halaman lalu coba lagi.' }
  }
  if (!String(payload.customer_id ?? '') && !(payload.customer_baru as { nama?: string } | null)?.nama?.trim()) {
    return { ok: false, pesan: 'Pilih customer, atau isi nama customer baru.' }
  }
  const { data, error } = await supabase.rpc('simpan_order', { payload })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/order')
  revalidatePath('/')
  redirect(`/order/${data}`)
}

export async function ubahStatus(id: string, status: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('orders').update({ status }).eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${id}`)
  revalidatePath('/order')
  revalidatePath('/')
  return { ok: true }
}

export async function hapusOrder(id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('orders').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath('/order')
  revalidatePath('/')
  redirect('/order')
}

export async function tambahBiaya(orderId: string, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const nama_biaya = String(fd.get('nama_biaya') ?? '').trim()
  const nominal = parseRupiah(String(fd.get('nominal') ?? ''))
  if (!nama_biaya) return { ok: false, pesan: 'Isi nama biaya, mis. Sablon.' }
  if (!nominal) return { ok: false, pesan: 'Isi nominal biaya.' }
  const { error } = await supabase.from('order_costs').insert({
    order_id: orderId,
    nama_biaya,
    cara_hitung: fd.get('cara_hitung') === 'per_pcs' ? 'per_pcs' : 'total',
    nominal,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  return { ok: true, pesan: `${nama_biaya} ditambahkan.` }
}

export async function hapusBiaya(orderId: string, id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('order_costs').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  return { ok: true }
}

export async function pakaiBahan(orderId: string, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const lot_id = String(fd.get('lot_id') ?? '')
  const jumlah = parseDesimal(String(fd.get('jumlah') ?? ''))
  if (!lot_id) return { ok: false, pesan: 'Pilih bahan dari stok.' }
  if (!(jumlah > 0)) return { ok: false, pesan: 'Isi jumlah yang dipakai, lebih dari 0.' }
  const { error } = await supabase.from('material_usages').insert({
    order_id: orderId,
    lot_id,
    jumlah,
    tgl: String(fd.get('tgl') || '') || undefined,
    catatan: String(fd.get('catatan') ?? '').trim() || null,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  revalidatePath('/stok')
  return { ok: true, pesan: 'Pemakaian bahan dicatat.' }
}

export async function hapusPemakaian(orderId: string, id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('material_usages').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  revalidatePath('/stok')
  return { ok: true }
}

export async function catatPembayaran(orderId: string, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const nominal = parseRupiah(String(fd.get('nominal') ?? ''))
  if (!nominal) return { ok: false, pesan: 'Isi nominal pembayaran.' }
  const { error } = await supabase.from('payments').insert({
    order_id: orderId,
    nominal,
    tgl: String(fd.get('tgl') || '') || undefined,
    jenis: String(fd.get('jenis') || 'dp'),
    metode: String(fd.get('metode') || 'transfer'),
    rekening: String(fd.get('rekening') ?? '').trim() || null,
    bukti: String(fd.get('bukti') ?? '') || null,
    catatan: String(fd.get('catatan') ?? '').trim() || null,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  revalidatePath('/order')
  revalidatePath('/')
  return { ok: true, pesan: 'Pembayaran dicatat. Invoice ikut diperbarui.' }
}

export async function hapusPembayaran(orderId: string, id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('payments').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  revalidatePath('/')
  return { ok: true }
}

export async function tandaiInvoiceTerkirim(orderId: string): Promise<Hasil> {
  const { supabase } = await sesi()
  await supabase.from('invoices').update({ terakhir_dikirim: new Date().toISOString() }).eq('order_id', orderId)
  revalidatePath(`/order/${orderId}`)
  return { ok: true }
}

const JENIS_REJECT = ['sisa', 'rusak', 'reject'] as const

export async function tambahReject(orderId: string, _: Hasil, fd: FormData): Promise<Hasil> {
  const { supabase } = await sesi()
  const jenis = String(fd.get('jenis') ?? '')
  const qty = Number(String(fd.get('qty') ?? '').replace(/[^\d]/g, '') || 0)
  if (!JENIS_REJECT.includes(jenis as (typeof JENIS_REJECT)[number])) return { ok: false, pesan: 'Pilih jenisnya: sisa, rusak, atau reject.' }
  if (qty <= 0) return { ok: false, pesan: 'Isi jumlah pcs, minimal 1.' }
  const { error } = await supabase.from('order_rejects').insert({
    order_id: orderId,
    jenis,
    qty,
    tgl: String(fd.get('tgl') ?? '') || undefined,
    nama_barang: String(fd.get('nama_barang') ?? '').trim() || null,
    ukuran:
      String(fd.get('ukuran') ?? '')
        .trim()
        .toUpperCase() || null,
    catatan: String(fd.get('catatan') ?? '').trim() || null,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  return { ok: true, pesan: `${qty} pcs ${jenis} dicatat.` }
}

export async function hapusReject(orderId: string, id: string): Promise<Hasil> {
  const { supabase } = await sesi()
  const { error } = await supabase.from('order_rejects').delete().eq('id', id)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`)
  return { ok: true }
}

/** Isi HPP per pcs yang masih kosong di order ini dengan HPP standar sesuai lengan. */
export async function isiHppStandar(orderId: string): Promise<Hasil> {
  const { supabase, pemilik } = await sesi()
  if (!pemilik) return { ok: false, pesan: 'Hanya pemilik yang bisa mengubah HPP.' }
  const { data: p } = await supabase.from('pengaturan').select('hpp_pendek, hpp_panjang, hpp_tanpa').eq('id', 1).maybeSingle()
  const standar: Record<string, number> = {
    pendek: Number(p?.hpp_pendek ?? 0),
    panjang: Number(p?.hpp_panjang ?? 0),
    tanpa: Number(p?.hpp_tanpa ?? 0),
  }
  if (!Object.values(standar).some(Boolean)) return { ok: false, pesan: 'HPP standar belum diisi. Isi dulu di Pengaturan.' }
  for (const [lengan, nilai] of Object.entries(standar)) {
    if (!nilai) continue
    const { error } = await supabase
      .from('order_items')
      .update({ hpp_per_pcs: nilai })
      .eq('order_id', orderId)
      .eq('lengan', lengan)
      .is('hpp_per_pcs', null)
    if (error) return { ok: false, pesan: pesanGalat(error) }
  }
  revalidatePath(`/order/${orderId}`)
  revalidatePath('/laporan')
  revalidatePath('/')
  return { ok: true, pesan: 'HPP standar dipakai untuk order ini.' }
}

export async function ubahTanggalPemakaian(orderId: string, id: string, tgl: string): Promise<Hasil> {
  const { supabase } = await sesi()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || Number.isNaN(Date.parse(tgl))) return { ok: false, pesan: 'Tanggal tidak valid.' }
  const { data, error } = await supabase.from('material_usages').update({ tgl }).eq('id', id).select('id')
  if (error) return { ok: false, pesan: pesanGalat(error) }
  if (!data?.length) return { ok: false, pesan: 'Kamu tidak punya akses untuk mengubah catatan ini.' }
  revalidatePath(`/order/${orderId}`)
  return { ok: true }
}

/** Pilih penanda tangan invoice & faktur untuk order ini; kosong = pakai bawaan. */
export async function pilihPenandatangan(orderId: string, penandaId: string | null): Promise<Hasil> {
  const { supabase, pemilik } = await sesi()
  if (!pemilik) return { ok: false, pesan: 'Hanya pemilik yang bisa mengganti penanda tangan.' }
  const { error } = await supabase
    .from('orders')
    .update({ penandatangan_id: penandaId || null })
    .eq('id', orderId)
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`, 'layout')
  revalidatePath('/i', 'layout')
  return { ok: true }
}

/** Simpan catatan file faktur bertanda tangan yang sudah diunggah ke storage. */
export async function simpanDokumen(
  orderId: string,
  isi: { path: string; nama_file: string; tipe: string; tgl_diterima: string; catatan?: string },
): Promise<Hasil> {
  const { supabase, pemilik } = await sesi()
  if (!pemilik) return { ok: false, pesan: 'Hanya pemilik yang bisa menyimpan faktur.' }
  if (!isi.path.startsWith(`faktur-ttd/${orderId}/`)) return { ok: false, pesan: 'File tidak valid.' }
  const { error } = await supabase.from('dokumen_order').insert({
    order_id: orderId,
    jenis: 'faktur_ttd',
    path: isi.path,
    nama_file: isi.nama_file.slice(0, 200),
    tipe: isi.tipe,
    tgl_diterima: /^\d{4}-\d{2}-\d{2}$/.test(isi.tgl_diterima) ? isi.tgl_diterima : undefined,
    catatan: isi.catatan?.trim() || null,
  })
  if (error) return { ok: false, pesan: pesanGalat(error) }
  revalidatePath(`/order/${orderId}`, 'layout')
  return { ok: true }
}

export async function hapusDokumen(orderId: string, id: string): Promise<Hasil> {
  const { supabase, pemilik } = await sesi()
  if (!pemilik) return { ok: false, pesan: 'Hanya pemilik yang bisa menghapus faktur.' }
  const { data, error } = await supabase.from('dokumen_order').delete().eq('id', id).select('path')
  if (error) return { ok: false, pesan: pesanGalat(error) }
  if (data?.[0]?.path) await supabase.storage.from('nota').remove([data[0].path])
  revalidatePath(`/order/${orderId}`, 'layout')
  return { ok: true }
}
