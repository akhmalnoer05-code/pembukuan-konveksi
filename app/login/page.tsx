import type { Metadata } from 'next'
import { FormMasuk } from './form'

export const metadata: Metadata = { title: 'Masuk' }

export default async function HalamanMasuk({ searchParams }: { searchParams: Promise<{ lanjut?: string; nonaktif?: string }> }) {
  const sp = await searchParams
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="label-ukuran h-9 min-w-9 px-0 text-base" aria-hidden>
            K
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.01em]">Pembukuan Konveksi</h1>
            <p className="text-sm text-muted">Masuk untuk mencatat order dan pengeluaran.</p>
          </div>
        </div>
        <div className="panel p-5">
          {sp.nonaktif && (
            <p className="mb-4 rounded-[10px] bg-waspada-soft px-3 py-2.5 text-sm font-medium text-waspada">
              Akun ini belum aktif atau sudah dinonaktifkan. Hubungi pemilik usaha.
            </p>
          )}
          <FormMasuk lanjut={sp.lanjut} />
        </div>
        <p className="mt-4 text-center text-xs text-muted">Belum punya akun? Minta pemilik usaha membuatkannya.</p>
      </div>
    </main>
  )
}
