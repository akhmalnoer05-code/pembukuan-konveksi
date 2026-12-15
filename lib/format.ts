const rupiahFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const angkaFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

/** 32894000 -> "Rp32.894.000" (negatif: "−Rp1.000") */
export function rupiah(n: number | string | null | undefined): string {
  const v = Math.round(Number(n ?? 0))
  const s = 'Rp' + rupiahFmt.format(Math.abs(v))
  return v < 0 ? '−' + s : s
}

export function angka(n: number | string | null | undefined): string {
  return angkaFmt.format(Number(n ?? 0))
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

/** "2026-12-15" -> "15/12/2026" */
export function tanggal(iso: string | null | undefined): string {
  if (!iso) return '–'
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

/** "2026-12-15" -> "15 Des 2026" */
export function tanggalPendek(iso: string | null | undefined): string {
  if (!iso) return '–'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${BULAN[m - 1]} ${y}`
}

/** "2026-12" -> "Desember 2026" */
export function namaBulan(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return `${BULAN_PANJANG[m - 1]} ${y}`
}

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function hariIni(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

export function bulanIni(): string {
  return hariIni().slice(0, 7)
}

/** Rentang [awal, akhir) untuk bulan "YYYY-MM". */
export function rentangBulan(ym: string): { dari: string; sampai: string } {
  const [y, m] = ym.split('-').map(Number)
  const ny = m === 12 ? y + 1 : y
  const nm = m === 12 ? 1 : m + 1
  return { dari: `${ym}-01`, sampai: `${ny}-${String(nm).padStart(2, '0')}-01` }
}

export function geserBulan(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number)
  const t = y * 12 + (m - 1) + delta
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}

/** "Rp 1.250.000" / "1250000" -> 1250000 */
export function parseRupiah(s: string | null | undefined): number {
  const digits = String(s ?? '').replace(/[^\d]/g, '')
  return digits ? Number(digits) : 0
}

/** "23,5" / "23.5" -> 23.5 */
export function parseDesimal(s: string | null | undefined): number {
  const v = Number(String(s ?? '').trim().replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(v) ? v : 0
}

export function umurHari(iso: string): number {
  const a = Date.parse(iso.slice(0, 10))
  const b = Date.parse(hariIni())
  return Math.max(0, Math.round((b - a) / 864e5))
}

/** Nomor WA lokal "0812..." -> "62812..." untuk tautan wa.me */
export function nomorWa(no: string | null | undefined): string | null {
  if (!no) return null
  let d = no.replace(/[^\d]/g, '')
  if (!d) return null
  if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (d.startsWith('8')) d = '62' + d
  return d
}
