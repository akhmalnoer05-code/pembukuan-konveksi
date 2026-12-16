import { notFound } from 'next/navigation'
import { wajibPemilik } from '@/lib/auth'
import { konteksFormOrder } from '@/lib/data-order'
import { Judul } from '@/components/ui'
import { FormOrder } from '../../form-order'

export const metadata = { title: 'Ubah order' }

export default async function UbahOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await wajibPemilik()
  const [{ data: o }, { data: items }, k] = await Promise.all([
    supabase.from('orders').select('*').eq('id', id).maybeSingle(),
    supabase.from('order_items').select('id, nama_barang, warna, lengan, bahan, urutan, hpp_per_pcs').eq('order_id', id).order('urutan'),
    konteksFormOrder(supabase),
  ])
  if (!o) notFound()
  const ids = (items ?? []).map((i) => i.id)
  const { data: sizes } = ids.length
    ? await supabase.from('order_item_sizes').select('item_id, ukuran, qty, harga_satuan, urutan').in('item_id', ids).order('urutan')
    : { data: [] }

  return (
    <>
      <Judul judul={`Ubah ${o.kode}`} kembali={`/order/${id}`} />
      <FormOrder
        awal={{
          id: o.id,
          kode: o.kode,
          customer_id: o.customer_id ?? '',
          tgl_order: o.tgl_order,
          target_selesai: o.target_selesai ?? '',
          status: o.status,
          biaya_maklun_per_pcs: Number(o.biaya_maklun_per_pcs),
          catatan: o.catatan ?? '',
          items: (items ?? []).map((it) => ({
            key: it.id,
            nama_barang: it.nama_barang,
            warna: it.warna ?? '',
            lengan: it.lengan,
            bahan: it.bahan ?? '',
            hpp_per_pcs: Number(it.hpp_per_pcs ?? 0),
            ukuran: (sizes ?? [])
              .filter((s) => s.item_id === it.id)
              .map((s) => ({ ukuran: s.ukuran, qty: Number(s.qty), harga_satuan: Number(s.harga_satuan) })),
          })),
        }}
        {...k}
      />
    </>
  )
}
