import { notFound } from 'next/navigation'
import { wajibPemilik } from '@/lib/auth'
import { hariIni } from '@/lib/format'
import { logoUsaha, urlLogo } from '@/lib/logo'
import type { DataInvoice } from '@/components/invoice'
import { AturSurat } from './atur'
import { ambilPenanda } from '@/lib/penanda'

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
  return <AturSurat penanda={penanda} orderId={id} d={d} logoUrl={logoUsaha(supabase, d.usaha.logo_path)} ttdUrl={urlLogo(supabase, d.usaha.ttd_path)} hariIni={hariIni()} />
}
