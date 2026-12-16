import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createAnonClient } from '@/lib/supabase/server'
import { LembarInvoice, type DataInvoice } from '@/components/invoice'
import { SkalaKertas } from '@/components/skala-kertas'
import { logoUsaha, urlLogo } from '@/lib/logo'
import { TombolCetak } from './cetak'

export const metadata: Metadata = { title: 'Invoice', robots: { index: false, follow: false } }

export default async function InvoicePublik({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound()
  const supabase = createAnonClient()
  const { data } = await supabase.rpc('invoice_publik', { p_token: token })
  if (!data) notFound()
  const d = data as DataInvoice
  const logoUrl = logoUsaha(supabase, d.usaha.logo_path)
  const ttdUrl = urlLogo(supabase, d.usaha.ttd_path)
  return (
    <main className="min-h-dvh px-3 py-6 sm:py-10">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] justify-end">
        <TombolCetak />
      </div>
      <SkalaKertas>
        <LembarInvoice d={d} logoUrl={logoUrl} ttdUrl={ttdUrl} />
      </SkalaKertas>
    </main>
  )
}
