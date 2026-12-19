'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { BarChart3, Boxes, ClipboardList, Home, LogOut, Menu, PackagePlus, Plus, Receipt, Settings, Users, X, Hammer } from 'lucide-react'

type Item = { href: string; label: string; ikon: typeof Home; pemilik?: boolean }

const MENU: Item[] = [
  { href: '/', label: 'Beranda', ikon: Home },
  { href: '/order', label: 'Order', ikon: ClipboardList },
  { href: '/pengeluaran', label: 'Pengeluaran', ikon: Receipt },
  { href: '/barang-masuk', label: 'Barang masuk', ikon: PackagePlus },
  { href: '/stok', label: 'Stok bahan', ikon: Boxes },
  { href: '/laporan', label: 'Laporan', ikon: BarChart3, pemilik: true },
  { href: '/modal', label: 'Modal usaha', ikon: Hammer, pemilik: true },
  { href: '/master', label: 'Customer & supplier', ikon: Users },
  { href: '/pengaturan', label: 'Pengaturan', ikon: Settings },
]

function aktif(path: string, href: string) {
  return href === '/' ? path === '/' : path === href || path.startsWith(href + '/')
}

export function Navigasi({ pemilik, nama, namaUsaha, keluar }: { pemilik: boolean; nama: string; namaUsaha: string; keluar: () => Promise<void> }) {
  const path = usePathname()
  const [buka, setBuka] = useState(false)
  useEffect(() => setBuka(false), [path])
  const menu = MENU.filter((m) => !m.pemilik || pemilik)

  return (
    <>
      {/* Desktop: kolom navigasi */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-panel lg:flex">
        <Link href="/" className="flex items-center gap-3 px-5 pt-6 pb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-relayone.png" alt="" width={800} height={398} className="h-8 w-auto shrink-0" />
          <span className="min-w-0">
            <span className="block text-xs font-medium text-muted">Pembukuan</span>
            <span className="block truncate text-lg leading-tight font-bold tracking-[-0.01em]">{namaUsaha}</span>
          </span>
        </Link>
        <div className="px-3">
          <Link
            href="/pengeluaran/baru"
            className="mb-4 flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-indigo px-4 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-indigo-deep"
          >
            <Plus size={18} aria-hidden /> Catat pengeluaran
          </Link>
        </div>
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3">
          <ul className="flex flex-col gap-0.5">
            {menu.map((m) => {
              const on = aktif(path, m.href)
              return (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    aria-current={on ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-[9px] px-3 text-[0.9375rem] font-medium transition-colors duration-150 ${
                      on
                        ? 'bg-surface text-indigo-deep font-semibold shadow-[0_1px_2px_rgb(22_26_43/0.1)]'
                        : 'text-muted hover:bg-surface/70 hover:text-ink'
                    }`}
                  >
                    <m.ikon size={18} aria-hidden strokeWidth={on ? 2.25 : 1.75} />
                    {m.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="border-t border-line px-5 py-4">
          <p className="truncate text-sm font-semibold">{nama}</p>
          <p className="text-xs text-muted">{pemilik ? 'Pemilik' : 'Staf'}</p>
          <form action={keluar} className="mt-2">
            <button className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-sm font-medium text-muted hover:text-ink">
              <LogOut size={16} aria-hidden /> Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* HP: bilah atas */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-ground/95 px-4 backdrop-blur-sm lg:hidden">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-relayone.png" alt="" width={800} height={398} className="h-6 w-auto shrink-0" />
          <span className="truncate text-base font-bold">{namaUsaha}</span>
        </Link>
      </header>

      {/* HP: navigasi bawah */}
      <nav
        aria-label="Menu utama"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {[menu[0], menu[1]].map((m) => (
            <TabBawah key={m.href} item={m} on={aktif(path, m.href)} />
          ))}
          <li className="flex justify-center">
            <Link
              href="/pengeluaran/baru"
              className="-mt-4 flex size-14 flex-col items-center justify-center rounded-full bg-indigo text-white shadow-pop transition-colors duration-150 hover:bg-indigo-deep"
            >
              <Plus size={24} aria-hidden />
              <span className="sr-only">Catat pengeluaran</span>
            </Link>
          </li>
          <TabBawah item={MENU[4]} on={aktif(path, MENU[4].href)} />
          <li>
            <button
              type="button"
              onClick={() => setBuka(true)}
              aria-expanded={buka}
              className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium text-muted"
            >
              <Menu size={20} aria-hidden /> Lainnya
            </button>
          </li>
        </ul>
      </nav>

      {buka && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-ink/35" onClick={() => setBuka(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-[18px] bg-surface px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-pop">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">{nama}</p>
                <p className="text-xs text-muted">{pemilik ? 'Pemilik' : 'Staf'}</p>
              </div>
              <button
                type="button"
                onClick={() => setBuka(false)}
                className="flex size-11 items-center justify-center rounded-full hover:bg-ground"
                aria-label="Tutup menu"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            <ul className="grid grid-cols-1">
              {menu.map((m) => (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    aria-current={aktif(path, m.href) ? 'page' : undefined}
                    className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-base font-medium aria-[current=page]:bg-indigo-soft aria-[current=page]:text-indigo-deep"
                  >
                    <m.ikon size={20} aria-hidden /> {m.label}
                  </Link>
                </li>
              ))}
              <li>
                <form action={keluar}>
                  <button className="flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 text-base font-medium text-keluar">
                    <LogOut size={20} aria-hidden /> Keluar
                  </button>
                </form>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  )
}

function TabBawah({ item, on }: { item: Item; on: boolean }) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={on ? 'page' : undefined}
        className={`flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${on ? 'text-indigo' : 'text-muted'}`}
      >
        <item.ikon size={20} aria-hidden strokeWidth={on ? 2.25 : 1.75} />
        {item.label}
      </Link>
    </li>
  )
}
