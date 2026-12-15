'use client'

export default function Galat({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="panel mx-auto mt-10 max-w-md p-6 text-center">
      <h1 className="text-lg font-bold">Halaman gagal dimuat</h1>
      <p className="mt-1 text-sm text-muted">Biasanya karena koneksi terputus. Periksa internet lalu coba lagi.</p>
      <button onClick={reset} className="mt-4 min-h-11 rounded-[10px] bg-indigo px-4 font-semibold text-white hover:bg-indigo-deep">
        Coba lagi
      </button>
    </div>
  )
}
