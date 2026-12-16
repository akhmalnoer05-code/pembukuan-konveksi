import { sesi } from '@/lib/auth'
import { Judul } from '@/components/ui'
import { FormBarangMasuk } from './form'

export const metadata = { title: 'Catat barang masuk' }

export default async function BarangMasukBaru({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const sp = await searchParams
  const { supabase } = await sesi()
  const orderId = sp.order && /^[0-9a-f-]{36}$/i.test(sp.order) ? sp.order : null
  const { data: order } = orderId ? await supabase.from('orders').select('id, kode, tgl_order').eq('id', orderId).maybeSingle() : { data: null }
  const [{ data: suppliers }, { data: lots }] = await Promise.all([
    supabase.from('suppliers').select('id, nama').order('nama'),
    supabase.from('material_lots').select('bahan').limit(2000),
  ])
  const bahan = [...new Set((lots ?? []).map((l) => l.bahan))].sort()
  return (
    <>
      <Judul
        judul="Catat barang masuk"
        kembali={order ? `/order/${order.id}?tab=bahan` : '/barang-masuk'}
        sub={
          order
            ? `Bahan tambahan untuk ${order.kode}. Setelah disimpan, kamu kembali ke order ini untuk memakainya.`
            : 'Semua bahan masuk ke stok dulu, lalu dipakai per order dari halaman order.'
        }
      />
      <FormBarangMasuk suppliers={suppliers ?? []} daftarBahan={bahan} kembaliOrder={order?.id} tglOrder={order?.tgl_order} kodeOrder={order?.kode} />
    </>
  )
}
