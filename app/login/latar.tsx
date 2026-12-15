'use client'

import { useEffect, useRef, useState } from 'react'

/** Latar halaman masuk: Selandia Baru, Melbourne, Tokyo, Seoul (video gratis dari Pexels, 1080p). */
const ADEGAN = [
  {
    video: 'https://videos.pexels.com/video-files/30333848/13003035_1920_1080_25fps.mp4',
    poster: 'https://images.pexels.com/videos/30333848/glenorchy-mountains-new-zealand-30333848.jpeg?auto=compress&w=1600',
    tempat: 'Glenorchy, Selandia Baru',
    kredit: 'Sebastian Wright',
    halaman: 'https://www.pexels.com/video/tranquil-glenorchy-lakeside-view-30333848/',
  },
  {
    video: 'https://videos.pexels.com/video-files/38387845/16301443_1920_1080_30fps.mp4',
    poster: 'https://images.pexels.com/videos/38387845/pexels-photo-38387845.jpeg?auto=compress&w=1600',
    tempat: 'Flinders Street, Melbourne',
    kredit: 'Joolsmagools',
    halaman: 'https://www.pexels.com/video/flinders-street-station-with-trams-melbourne-38387845/',
  },
  {
    video: 'https://videos.pexels.com/video-files/14952031/14952031-hd_1920_1080_60fps.mp4',
    poster: 'https://images.pexels.com/videos/14952031/pexels-photo-14952031.jpeg?auto=compress&w=1600',
    tempat: 'Shibuya, Tokyo',
    kredit: 'Cheng',
    halaman: 'https://www.pexels.com/video/a-group-of-people-walking-at-shibuya-crossing-at-night-14952031/',
  },
  {
    video: 'https://videos.pexels.com/video-files/40425242/17273403_1920_1080_30fps.mp4',
    poster: 'https://images.pexels.com/videos/40425242/pexels-photo-40425242.jpeg?auto=compress&w=1600',
    tempat: 'Myeongdong, Seoul',
    kredit: 'FREE VIDEO HAPPY',
    halaman: 'https://www.pexels.com/video/bustling-street-market-in-seoul-south-korea-40425242/',
  },
] as const

const GANTI_MS = 5000

export function LatarLogin() {
  const [i, setI] = useState(0)
  const [modeVideo, setModeVideo] = useState(false)
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])

  // Video hanya di layar lebar, tanpa mode hemat data, dan tanpa permintaan kurangi gerak.
  useEffect(() => {
    const lebar = window.matchMedia('(min-width: 768px)').matches
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hemat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    setModeVideo(lebar && !kurangiGerak && !hemat)
  }, [])

  // Ganti adegan setiap 5 detik.
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % ADEGAN.length), GANTI_MS)
    return () => clearInterval(t)
  }, [])

  // Putar video aktif dari awal, jeda yang lain, dan siapkan video berikutnya.
  useEffect(() => {
    if (!modeVideo) return
    const berikut = (i + 1) % ADEGAN.length
    videoRefs.current.forEach((v, k) => {
      if (!v) return
      if (k === i) {
        v.preload = 'auto'
        v.currentTime = 0
        void v.play().catch(() => {})
      } else {
        v.pause()
        if (k === berikut && v.preload !== 'auto') {
          v.preload = 'auto'
          v.load()
        }
      }
    })
  }, [i, modeVideo])

  const a = ADEGAN[i]

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1d2433]">
      {ADEGAN.map((s, k) => (
        <div key={s.video} className={`absolute inset-0 transition-opacity duration-1000 ease-out ${k === i ? 'opacity-100' : 'opacity-0'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.poster} alt="" className={`absolute inset-0 h-full w-full object-cover ${modeVideo ? '' : 'latar-gerak'}`} />
          {modeVideo && (
            <video
              ref={(el) => {
                videoRefs.current[k] = el
              }}
              className="absolute inset-0 h-full w-full object-cover"
              src={s.video}
              muted
              loop
              playsInline
              preload={k === 0 || k === 1 ? 'auto' : 'none'}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          )}
        </div>
      ))}

      {/* Gelap di tepi supaya formulir dan teks tetap terbaca */}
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
