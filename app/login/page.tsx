import type { Metadata } from 'next'
import { FormMasuk } from './form'
import { LatarLogin } from './latar'

export const metadata: Metadata = { title: 'Masuk' }

export default async function HalamanMasuk({ searchParams }: { searchParams: Promise<{ lanjut?: string; nonaktif?: string }> }) {
  const sp = await searchParams
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center px-4 py-10">
      <LatarLogin />
      <div className="relative z-10 w-full max-w-sm">
        <div className="rounded-[18px] bg-surface/92 p-6 shadow-[0_24px_60px_-20px_rgb(10_14_28/0.6)] ring-1 ring-white/40 backdrop-blur-md">
          <div className="mb-5 flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-relayone.png" alt="" width={640} height={326} className="mb-2 h-14 w-auto" />
            <h1 className="text-2xl font-bold tracking-[-0.015em]">RelayOne</h1>
            <p className="text-sm text-muted">Masuk untuk mencatat order dan pengeluaran.</p>
          </div>
          {sp.nonaktif && (
            <p className="mb-4 rounded-[10px] bg-waspada-soft px-3 py-2.5 text-sm font-medium text-waspada">
              Akun ini belum aktif atau sudah dinonaktifkan. Hubungi pemilik usaha.
            </p>
          )}
          <FormMasuk lanjut={sp.lanjut} />
        </div>
        <p className="mt-4 text-center text-xs text-white/90 [text-shadow:0_1px_2px_rgb(0_0_0/0.5)]">Belum punya akun? Minta pemilik usaha membuatkannya.</p>
      </div>
    </main>
  )
}
