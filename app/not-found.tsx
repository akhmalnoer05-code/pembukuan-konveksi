import Link from 'next/link'

export default function TidakAda() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="label-ukuran">404</p>
      <h1 className="text-xl font-bold">Halaman tidak ditemukan</h1>
      <p className="max-w-sm text-sm text-muted">Data ini mungkin sudah dihapus, atau link-nya salah.</p>
      <Link href="/" className="mt-2 font-semibold text-indigo hover:underline">
        Kembali ke beranda
      </Link>
    </main>
  )
}
