export type Hasil = { ok: true; pesan?: string; id?: string } | { ok: false; pesan: string } | null

/** Ubah pesan galat database menjadi kalimat yang bisa dipahami pengguna. */
export function pesanGalat(err: { message?: string; code?: string } | null | undefined): string {
  const m = err?.message ?? ''
  if (/row-level security|permission denied/i.test(m)) return 'Akun Anda tidak punya akses untuk tindakan ini. Minta pemilik untuk melakukannya.'
  if (/duplicate key.*kode/i.test(m) || /orders_kode_key/.test(m)) return 'Kode order sudah dipakai. Gunakan kode lain.'
  if (/duplicate key.*kategori|kategori_pengeluaran_nama_key/i.test(m)) return 'Kategori dengan nama itu sudah ada.'
  if (/violates foreign key/i.test(m)) return 'Data ini masih dipakai di catatan lain, jadi belum bisa dihapus.'
  if (/invalid input syntax/i.test(m)) return 'Ada isian dengan format yang salah. Periksa angka dan tanggal.'
  if (m) return m.replace(/^ERROR:\s*/, '')
  return 'Gagal menyimpan. Periksa koneksi lalu coba lagi.'
}
