export const UKURAN_STANDAR = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const

export const STATUS_ORDER = [
  { value: 'draft', label: 'Draft' },
  { value: 'produksi', label: 'Produksi' },
  { value: 'siap_kirim', label: 'Siap kirim' },
  { value: 'dikirim', label: 'Dikirim' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'batal', label: 'Batal' },
] as const

export type StatusOrder = (typeof STATUS_ORDER)[number]['value']

export function labelStatus(s: string): string {
  return STATUS_ORDER.find((x) => x.value === s)?.label ?? s
}

export const JENIS_BAYAR = [
  { value: 'dp', label: 'DP' },
  { value: 'cicilan', label: 'Cicilan' },
  { value: 'pelunasan', label: 'Pelunasan' },
] as const

export const METODE_BAYAR = [
  { value: 'transfer', label: 'Transfer' },
  { value: 'tunai', label: 'Tunai' },
  { value: 'qris', label: 'QRIS' },
] as const

export const JENIS_SUPPLIER = [
  { value: 'kain', label: 'Kain' },
  { value: 'rib', label: 'Rib' },
  { value: 'maklun', label: 'Maklun' },
  { value: 'sablon', label: 'Sablon/bordir' },
  { value: 'lainnya', label: 'Lainnya' },
] as const

export const JENIS_BAHAN = [
  { value: 'kain', label: 'Kain (per rol)' },
  { value: 'rib', label: 'Rib' },
  { value: 'lainnya', label: 'Lainnya' },
] as const

export const LENGAN = [
  { value: 'pendek', label: 'Pendek' },
  { value: 'panjang', label: 'Panjang' },
  { value: 'tanpa', label: 'Tanpa lengan' },
] as const

export function labelDari<T extends readonly { value: string; label: string }[]>(list: T, v: string | null | undefined) {
  return list.find((x) => x.value === v)?.label ?? v ?? '–'
}

/** Kategori modal usaha (investasi untuk membangun usaha, bukan biaya per order). */
export const KATEGORI_MODAL = [
  { value: 'tempat', label: 'Tempat & bangunan', contoh: 'tempat cutting, gudang' },
  { value: 'mesin', label: 'Mesin', contoh: 'mesin jahit, mesin press' },
  { value: 'alat', label: 'Alat & perkakas', contoh: 'meja sablon, screen, gunting' },
  { value: 'perlengkapan', label: 'Perlengkapan', contoh: 'rak, lampu, kipas' },
  { value: 'renovasi', label: 'Renovasi', contoh: 'cat, listrik, atap' },
  { value: 'lainnya', label: 'Lainnya', contoh: '' },
] as const
