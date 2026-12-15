import { sesi } from '@/lib/auth'
import { Judul } from '@/components/ui'
import { FormPengeluaran } from './form'

export const metadata = { title: 'Catat pengeluaran' }

export default async function PengeluaranBaru({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const sp = await searchParams
  const { supabase } = await sesi()
  const [{ data: orders }, { data: kategori }] = await Promise.all([
    supabase.from('v_order_ringkas').select('id, kode, customer_nama, status').neq('status', 'batal').order('tgl_order', { ascending: false }).limit(300),
    supabase.from('kategori_pengeluaran').select('id, nama').order('urutan').order('nama'),
  ])
  return (
    <div className="mx-auto max-w-2xl">
      <Judul judul="Catat pengeluaran" kembali="/pengeluaran" sub="Bensin, ongkir, transport, dan biaya jalan lain. Langsung masuk ke order-nya." />
      <FormPengeluaran orders={orders ?? []} kategori={kategori ?? []} orderAwal={sp.order} />
    </div>
  )
}
