const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']

/** 1250000 -> "satu juta dua ratus lima puluh ribu" */
export function terbilang(n: number): string {
  n = Math.floor(Math.abs(n))
  if (n === 0) return 'nol'
  const t = (x: number): string => {
    if (x < 12) return SATUAN[x]
    if (x < 20) return `${SATUAN[x - 10]} belas`
    if (x < 100) return `${SATUAN[Math.floor(x / 10)]} puluh ${t(x % 10)}`
    if (x < 200) return `seratus ${t(x - 100)}`
    if (x < 1000) return `${SATUAN[Math.floor(x / 100)]} ratus ${t(x % 100)}`
    if (x < 2000) return `seribu ${t(x - 1000)}`
    if (x < 1e6) return `${t(Math.floor(x / 1000))} ribu ${t(x % 1000)}`
    if (x < 1e9) return `${t(Math.floor(x / 1e6))} juta ${t(x % 1e6)}`
    if (x < 1e12) return `${t(Math.floor(x / 1e9))} miliar ${t(x % 1e9)}`
    return `${t(Math.floor(x / 1e12))} triliun ${t(x % 1e12)}`
  }
  return t(n).replace(/\s+/g, ' ').trim()
}

/** "2026-12-16" -> "16 Desember 2026" */
export function tanggalPanjang(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`)
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(d)
}
