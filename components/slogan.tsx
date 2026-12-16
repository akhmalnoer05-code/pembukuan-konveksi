/** Penutup dokumen (invoice, surat): logo kecil + slogan, di tengah bawah. */
export function SloganDokumen({ logoUrl, className = '' }: { logoUrl?: string | null; className?: string }) {
  return (
    <footer className={`flex items-center justify-center gap-2.5 border-t border-line pt-3 text-muted ${className}`}>
      {logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-4 w-auto" />
      )}
      <p className="text-xs font-medium tracking-[0.02em] italic">Stitching the Future.</p>
    </footer>
  )
}
