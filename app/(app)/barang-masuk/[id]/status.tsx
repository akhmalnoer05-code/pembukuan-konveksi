'use client'

import { useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { kelasTombol } from '@/components/ui'
import { ubahStatusBayar } from '../actions'

export function TombolStatusBayar({ id, status }: { id: string; status: string }) {
  const [jalan, mulai] = useTransition()
  const lunas = status === 'lunas'
  return (
    <button
      type="button"
      disabled={jalan}
      className={kelasTombol(lunas ? 'kedua' : 'utama')}
      onClick={() => mulai(async () => void (await ubahStatusBayar(id, lunas ? 'belum_lunas' : 'lunas')))}
    >
      {jalan && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {lunas ? 'Tandai belum lunas' : 'Tandai sudah lunas'}
    </button>
  )
}
