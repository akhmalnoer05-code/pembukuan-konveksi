'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Lebar lembar A4 di layar (210mm pada 96dpi). */
const LEBAR_A4 = 794

/**
 * Menampilkan dokumen dengan tata letak kertas A4 yang sama di semua layar.
 * Di layar yang lebih sempit (HP), lembar diperkecil utuh seperti membuka PDF, bukan disusun ulang.
 * Saat dicetak, skala kembali 1.
 */
export function SkalaKertas({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [skala, setSkala] = useState(1)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ukur = () => setSkala(Math.min(1, el.clientWidth / LEBAR_A4))
    ukur()
    const ro = new ResizeObserver(ukur)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="w-full overflow-hidden print:overflow-visible">
      <div className="mx-auto w-[210mm] [zoom:var(--skala)] print:w-auto print:[zoom:1]" style={{ '--skala': skala } as React.CSSProperties}>
        {children}
      </div>
    </div>
  )
}
