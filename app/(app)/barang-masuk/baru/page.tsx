import { sesi } from '@/lib/auth'
import { Judul } from '@/components/ui'
import { FormBarangMasuk } from './form'

export const metadata = { title: 'Catat barang masuk' }

export default async function BarangMasukBaru() {
  const { supabase } = await sesi()
  const [{ data: suppliers }, { data: lots }] = await Promise.all([
    supabase.from('suppliers').select('id, nama').order('nama'),
    supabase.from('material_lots').select('bahan').limit(2000),
  ])
  const bahan = [...new Set((lots ?? []).map((l) => l.bahan))].sort()
  return (
    <>
      <Judul judul="Catat barang masuk" kembali="/barang-masuk" sub="Semua bahan masuk ke stok dulu, lalu dipakai per order dari halaman order." />
      <FormBarangMasuk suppliers={suppliers ?? []} daftarBahan={bahan} />
    </>
  )
}
