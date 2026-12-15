'use client'

import { useEffect, useRef, useState } from 'react'

/** Latar halaman masuk: pemandangan Swiss & Selandia Baru (video gratis dari Pexels). */
const ADEGAN = [
  {
    video: 'https://videos.pexels.com/video-files/29003680/12543125_2560_1440_29fps.mp4',
    poster: 'https://images.pexels.com/videos/29003680/kandersteg-lake-oeschinen-lanndscape-migrant-29003680.jpeg?auto=compress&w=1920',
    tempat: 'Danau Oeschinen, Swiss',
    kredit: 'Flex Journey',
    halaman: 'https://www.pexels.com/video/breathtaking-view-of-lake-oeschinen-and-swiss-alps-29003680/',
  },
  {
    video: 'https://videos.pexels.com/video-files/30333848/13003036_2560_1440_25fps.mp4',
    poster: 'https://images.pexels.com/videos/30333848/glenorchy-mountains-new-zealand-30333848.jpeg?auto=compress&w=1920',
    tempat: 'Glenorchy, Selandia Baru',
    kredit: 'Sebastian Wright',
    halaman: 'https://www.pexels.com/video/tranquil-glenorchy-lakeside-view-30333848/',
  },
] as const

const GANTI_FOTO_MS = 12000

export function LatarLogin() {
  const [i, setI] = useState(0)
  const [modeVideo, setModeVideo] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  // Video hanya di layar lebar, tanpa mode hemat data, dan tanpa permintaan kurangi gerak.
  useEffect(() => {
    const lebar = window.matchMedia('(min-width: 768px)').matches
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hemat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    setModeVideo(lebar && !kurangiGerak && !hemat)
  }, [])

  // Mode foto: ganti adegan berkala.
  useEffect(() => {
    if (modeVideo) return
    const t = setInterval(() => setI((x) => (x + 1) % ADEGAN.length), GANTI_FOTO_MS)
    return () => clearInterval(t)
  }, [modeVideo])

  const a = ADEGAN[i]

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1d2433]">
      {ADEGAN.map((s, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={s.poster}
          src={s.poster}
          alt=""
          className={`latar-gerak absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ease-out ${
            k === i ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {modeVideo && (
        <video
          key={a.video}
          ref={videoRef}
          className="latar-muncul absolute inset-0 h-full w-full object-cover"
          src={a.video}
          poster={a.poster}
          autoPlay
          muted
          playsInline
          preload="auto"
          onEnded={() => setI((x) => (x + 1) % ADEGAN.length)}
          onError={() => setModeVideo(false)}
        />
      )}

      {/* Gelap di bawah & samping supaya formulir dan teks tetap terbaca */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(10_14_28/0.15),rgb(10_14_28/0.55))]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgb(10_14_28/0.6)] to-transparent" />

      <p className="absolute bottom-4 left-4 z-10 text-xs text-white/85 [text-shadow:0_1px_2px_rgb(0_0_0/0.5)]">
        {a.tempat} ·{' '}
        <a href={a.halaman} target="_blank" rel="noreferrer" className="underline decoration-white/40 underline-offset-2 hover:decoration-white">
          {a.kredit} / Pexels
        </a>
      </p>
    </div>
  )
}
