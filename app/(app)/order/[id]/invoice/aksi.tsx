'use client'

import { useState } from 'react'
import { Check, Copy, Download, MessageCircle } from 'lucide-react'
import { kelasTombol } from '@/components/ui'
import { tandaiInvoiceTerkirim } from '../../actions'

export function AksiInvoice({
  orderId,
  link,
  waUrl,
  adaNomor,
  terakhirDikirim,
}: {
  orderId: string
  link: string
  waUrl: string
  adaNomor: boolean
  terakhirDikirim: string | null
}) {
  const [disalin, setDisalin] = useState(false)
  return (
    <div className="mb-5 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={kelasTombol('utama')} onClick={() => window.print()}>
          <Download size={18} aria-hidden /> Unduh PDF
        </button>
        <a
          href={waUrl}
          target="_blank"
          rel="noreferrer"
          className={kelasTombol('kedua')}
          onClick={() => {
            void tandaiInvoiceTerkirim(orderId)
          }}
        >
          <MessageCircle size={18} aria-hidden /> Kirim via WhatsApp
        </a>
        <button
          type="button"
          className={kelasTombol('polos')}
          onClick={async () => {
            await navigator.clipboard.writeText(link)
            setDisalin(true)
            setTimeout(() => setDisalin(false), 2000)
          }}
        >
          {disalin ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          {disalin ? 'Link disalin' : 'Salin link'}
        </button>
      </div>
      <p className="text-xs text-muted">
        Unduh PDF membuka dialog cetak; pilih “Simpan sebagai PDF”.
        {!adaNomor && ' Nomor WhatsApp customer belum diisi, jadi kamu perlu memilih kontaknya sendiri.'}
        {terakhirDikirim && ` Terakhir dikirim ${new Date(terakhirDikirim).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}.`}
      </p>
    </div>
  )
}
