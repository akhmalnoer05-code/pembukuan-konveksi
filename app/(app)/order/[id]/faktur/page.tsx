import { notFound } from 'next/navigation'
import { wajibPemilik } from '@/lib/auth'
import { hariIni } from '@/lib/format'
import { logoUsaha, urlLogo } from '@/lib/logo'
import type { DataInvoice } from '@/components/invoice'
import { AturSurat } from './atur'
import { ambilPenanda } from '@/lib/penanda'
import { ArsipFakturTtd } from '@/components/faktur-ttd'

export const metadata = { title: 'Faktur & kesepakatan pembayaran' }

export default async function HalamanFaktur({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await wajibPemilik()
  const { data: inv } = await supabase.from('invoices').select('token').eq('order_id', id).maybeSingle()
  if (!inv) notFound()
  const { data } = await supabase.rpc('invoice_publik', { p_token: inv.token })
  if (!data) notFound()
  const d = data as DataInvoice
  const penanda = await ambilPenanda(supabase)
  const { data: dok } = await supabase
    .from('dokumen_order')
    .select('id, path, nama_file, tipe, tgl_diterima')
    .eq('order_id', id)
    .eq('jenis', 'faktur_ttd')
    .order('created_at')
  const { data: url } = dok?.length
    ? await supabase.storage.from('nota').createSignedUrls(
        dok.map((x) => x.path),
        3600,
      )
    : { data: [] }
  const dokumen = (dok ?? []).map((x) => ({ ...x, url: url?.find((u) => u.path === x.path)?.signedUrl ?? null }))
  return (
    <AturSurat
      arsip={<ArsipFakturTtd orderId={id} dokumen={dokumen} />}
      penanda={penanda}
      orderId={id}
      d={d}
      logoUrl={logoUsaha(supabase, d.usaha.logo_path)}
      ttdUrl={urlLogo(supabase, d.usaha.ttd_path)}
      hariIni={hariIni()}
    />
  )
}
