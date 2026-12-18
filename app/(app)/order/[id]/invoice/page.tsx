import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { wajibPemilik } from '@/lib/auth'
import { nomorWa, rupiah } from '@/lib/format'
import { Judul } from '@/components/ui'
import { LembarInvoice, type DataInvoice } from '@/components/invoice'
import { SkalaKertas } from '@/components/skala-kertas'
import { logoUsaha, urlLogo } from '@/lib/logo'
import { AksiInvoice } from './aksi'
import { PilihPenanda } from '@/components/pilih-penanda'
import { ambilPenanda } from '@/lib/penanda'

export const metadata = { title: 'Invoice' }

export default async function HalamanInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await wajibPemilik()
  const { data: inv } = await supabase.from('invoices').select('token, nomor, terakhir_dikirim').eq('order_id', id).maybeSingle()
  if (!inv) notFound()
  const { data } = await supabase.rpc('invoice_publik', { p_token: inv.token })
  if (!data) notFound()
  const d = data as DataInvoice

  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('x-forwarded-host') ?? h.get('host')}`
  const link = `${origin}/i/${inv.token}`
  const logoUrl = logoUsaha(supabase, d.usaha.logo_path)
  const ttdUrl = urlLogo(supabase, d.usaha.ttd_path)
  const penanda = await ambilPenanda(supabase)

  const sisa = Math.max(0, Number(d.order.sisa))
  const pesan = [
    `Halo ${d.customer.nama ?? ''},`,
    ``,
    `Berikut invoice ${d.invoice.nomor} untuk order ${d.order.kode} (${d.order.total_pcs} pcs).`,
    `Total: ${rupiah(d.order.tagihan)}`,
    sisa > 0 ? `Sisa tagihan: ${rupiah(sisa)}` : `Status: LUNAS. Terima kasih!`,
    ``,
    `Lihat & unduh invoice: ${link}`,
    ...(sisa > 0 && d.usaha.no_rekening
      ? [``, `Transfer ke ${d.usaha.bank ?? ''} ${d.usaha.no_rekening}${d.usaha.atas_nama ? ` a.n. ${d.usaha.atas_nama}` : ''}`]
      : []),
  ].join('\n')
  const wa = nomorWa(d.customer.no_wa)
  const waUrl = `https://wa.me/${wa ?? ''}?text=${encodeURIComponent(pesan)}`

  return (
    <>
      <div className="no-print">
        <Judul kembali={`/order/${id}`} judul={`Invoice ${d.invoice.nomor}`} sub="Isinya ikut berubah setiap ada pembayaran baru." />
        <AksiInvoice orderId={id} link={link} waUrl={waUrl} adaNomor={Boolean(wa)} terakhirDikirim={inv.terakhir_dikirim} />
        <div className="mb-5 max-w-sm">
          <PilihPenanda orderId={id} daftar={penanda.daftar} terpilih={d.order.penandatangan_id ?? null} namaBawaan={penanda.namaBawaan} />
        </div>
      </div>
      <SkalaKertas>
        <LembarInvoice d={d} logoUrl={logoUrl} ttdUrl={ttdUrl} />
      </SkalaKertas>
    </>
  )
}
