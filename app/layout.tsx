import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'RelayOne', template: '%s · RelayOne' },
  description: 'Catat order, bahan, biaya, dan pembayaran konveksi di satu tempat.',
  icons: { icon: [{ url: '/favicon-64.png', type: 'image/png', sizes: '64x64' }], apple: '/icon-180.png' },
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2b3990',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
