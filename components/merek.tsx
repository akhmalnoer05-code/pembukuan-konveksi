/** Logo dengan nama usaha tepat di bawahnya, rata tengah terhadap logo. */
export function MerekUsaha({ logoUrl, nama, besar = false }: { logoUrl?: string | null; nama: string; besar?: boolean }) {
  return (
    <div className="inline-flex shrink-0 flex-col items-center">
      {logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={`Logo ${nama}`} className={`w-auto object-contain ${besar ? 'h-14 max-w-44' : 'h-11 max-w-36 print:h-10'}`} />
      )}
      <p className={`mt-1.5 leading-none font-bold tracking-[0.01em] ${besar ? 'text-lg' : 'text-base'}`}>{nama}</p>
    </div>
  )
}
