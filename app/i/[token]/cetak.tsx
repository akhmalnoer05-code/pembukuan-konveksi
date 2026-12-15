'use client'

import { Download } from 'lucide-react'
import { kelasTombol } from '@/components/ui'

export function TombolCetak() {
  return (
    <button type="button" className={kelasTombol('utama')} onClick={() => window.print()}>
      <Download size={18} aria-hidden /> Unduh PDF
    </button>
  )
}
