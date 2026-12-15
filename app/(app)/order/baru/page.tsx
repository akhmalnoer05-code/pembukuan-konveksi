import { wajibPemilik } from '@/lib/auth'
import { hariIni } from '@/lib/format'
import { konteksFormOrder } from '@/lib/data-order'
import { Judul } from '@/components/ui'
import { FormOrder } from '../form-order'

export const metadata = { title: 'Order baru' }

export default async function OrderBaru() {
  const { supabase } = await wajibPemilik()
  const k = await konteksFormOrder(supabase)
  return (
    <>
      <Judul judul="Order baru" kembali="/order" sub="Isi model, warna, bahan, lalu jumlah dan harga per ukuran." />
      <FormOrder
        awal={{ kode: '', customer_id: '', tgl_order: hariIni(), target_selesai: '', status: 'draft', biaya_maklun_per_pcs: 0, catatan: '', items: [] }}
        {...k}
      />
    </>
  )
}
