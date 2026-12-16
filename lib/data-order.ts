import type { SupabaseClient } from '@supabase/supabase-js'

/** Data pendukung formulir order: daftar customer, harga terakhir, nomor urut kode, daftar bahan. */
export async function konteksFormOrder(supabase: SupabaseClient) {
  const [cust, harga, kode, lots, peng] = await Promise.all([
    supabase.from('customers').select('id, nama, kota').order('nama'),
    supabase.from('v_harga_terakhir').select('nama_barang, bahan, ukuran, harga_satuan').limit(2000),
    supabase.from('orders').select('kode').limit(5000),
    supabase.from('material_lots').select('bahan').limit(2000),
    supabase.from('pengaturan').select('hpp_pendek, hpp_panjang, hpp_tanpa').eq('id', 1).maybeSingle(),
  ])

  const hargaTerakhir: Record<string, Record<string, number>> = {}
  for (const h of harga.data ?? []) {
    const k = `${String(h.nama_barang).trim().toLowerCase()}|${String(h.bahan).trim().toLowerCase()}`
    ;(hargaTerakhir[k] ??= {})[h.ukuran] = Number(h.harga_satuan)
  }

  const jumlahPerKota: Record<string, number> = {}
  for (const o of kode.data ?? []) {
    const m = String(o.kode).match(/^(.*?)\s+(\d+)$/)
    if (!m) continue
    const p = m[1].trim().toLowerCase()
    jumlahPerKota[p] = Math.max(jumlahPerKota[p] ?? 0, Number(m[2]))
  }

  const bahan = new Set<string>()
  for (const l of lots.data ?? []) bahan.add(l.bahan)
  for (const h of harga.data ?? []) if (h.bahan) bahan.add(h.bahan)

  return {
    customers: cust.data ?? [],
    hargaTerakhir,
    jumlahPerKota,
    daftarBahan: [...bahan].sort(),
    hppStandar: {
      pendek: Number(peng.data?.hpp_pendek ?? 0),
      panjang: Number(peng.data?.hpp_panjang ?? 0),
      tanpa: Number(peng.data?.hpp_tanpa ?? 0),
    } as Record<string, number>,
  }
}
