'use client'

import { useActionState, useMemo, useState } from 'react'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { Field, Input, Select, Textarea, kelasTombol } from '@/components/ui'
import { InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import { LENGAN, STATUS_ORDER, UKURAN_STANDAR } from '@/lib/konstanta'
import { rupiah } from '@/lib/format'
import { simpanOrder } from './actions'

export type BarisUkuran = { ukuran: string; qty: number; harga_satuan: number }
export type ItemOrder = { key: string; nama_barang: string; warna: string; lengan: string; bahan: string; hpp_per_pcs: number; ukuran: BarisUkuran[] }
export type DataOrder = {
  id?: string
  kode: string
  customer_id: string
  tgl_order: string
  target_selesai: string
  status: string
  biaya_maklun_per_pcs: number
  catatan: string
  items: ItemOrder[]
}

type Customer = { id: string; nama: string; kota: string | null }

const kunci = () => Math.random().toString(36).slice(2)

function itemKosong(hppStandar: Record<string, number>): ItemOrder {
  return {
    key: kunci(),
    nama_barang: '',
    warna: '',
    lengan: 'pendek',
    bahan: '',
    hpp_per_pcs: hppStandar.pendek ?? 0,
    ukuran: UKURAN_STANDAR.map((u) => ({ ukuran: u, qty: 0, harga_satuan: 0 })),
  }
}

export function FormOrder({
  awal,
  customers,
  hargaTerakhir,
  jumlahPerKota,
  daftarBahan,
  hppStandar,
}: {
  awal: DataOrder
  customers: Customer[]
  hargaTerakhir: Record<string, Record<string, number>>
  jumlahPerKota: Record<string, number>
  daftarBahan: string[]
  hppStandar: Record<string, number>
}) {
  const [hasil, aksi] = useActionState(simpanOrder, null)
  const [d, setD] = useState<DataOrder>(() => (awal.items.length ? awal : { ...awal, items: [itemKosong(hppStandar)] }))
  const [baru, setBaru] = useState({ nama: '', kota: '', no_wa: '' })
  const [kodeDisentuh, setKodeDisentuh] = useState(Boolean(awal.id))

  const set = <K extends keyof DataOrder>(k: K, v: DataOrder[K]) => setD((x) => ({ ...x, [k]: v }))
  const setItem = (i: number, patch: Partial<ItemOrder>) =>
    setD((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }))
  const setUkuran = (i: number, u: number, patch: Partial<BarisUkuran>) =>
    setD((x) => ({
      ...x,
      items: x.items.map((it, j) => (j === i ? { ...it, ukuran: it.ukuran.map((r, k) => (k === u ? { ...r, ...patch } : r)) } : it)),
    }))

  function usulKode(kota: string) {
    if (kodeDisentuh || !kota) return
    const n = (jumlahPerKota[kota.toLowerCase()] ?? 0) + 1
    set('kode', `${kota} ${String(n).padStart(3, '0')}`)
  }

  function isiHargaTerakhir(i: number) {
    const it = d.items[i]
    const k = `${it.nama_barang.trim().toLowerCase()}|${it.bahan.trim().toLowerCase()}`
    const h = hargaTerakhir[k]
    if (!h || it.ukuran.some((r) => r.harga_satuan > 0)) return
    setItem(i, { ukuran: it.ukuran.map((r) => ({ ...r, harga_satuan: h[r.ukuran] ?? r.harga_satuan })) })
  }

  const ringkas = useMemo(() => {
    let pcs = 0
    let tagihan = 0
    let hpp = 0
    for (const it of d.items)
      for (const r of it.ukuran) {
        pcs += r.qty
        tagihan += r.qty * r.harga_satuan
        hpp += r.qty * it.hpp_per_pcs
      }
    return { pcs, tagihan, hpp, adaHpp: d.items.some((it) => it.hpp_per_pcs > 0) }
  }, [d.items])

  const payload = JSON.stringify({
    ...d,
    customer_id: d.customer_id === '__baru' ? '' : d.customer_id,
    customer_baru: d.customer_id === '__baru' ? baru : null,
    items: d.items.map(({ key: _k, ...it }) => ({ ...it, ukuran: it.ukuran.filter((r) => r.ukuran.trim()) })),
  })

  return (
    <Formulir aksi={aksi} className="flex flex-col gap-5">
      <input type="hidden" name="payload" value={payload} />

      <section className="panel grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <Field label="Customer" htmlFor="customer">
          <Select
            id="customer"
            value={d.customer_id}
            onChange={(e) => {
              set('customer_id', e.target.value)
              const c = customers.find((x) => x.id === e.target.value)
              if (c?.kota) usulKode(c.kota)
            }}
          >
            <option value="">Pilih customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nama}
                {c.kota ? ` (${c.kota})` : ''}
              </option>
            ))}
            <option value="__baru">+ Customer baru</option>
          </Select>
        </Field>
        <Field label="Kode order" htmlFor="kode" hint="Contoh: Makassar 001. Terisi otomatis dari kota customer.">
          <Input
            id="kode"
            required
            value={d.kode}
            onChange={(e) => {
              setKodeDisentuh(true)
              set('kode', e.target.value)
            }}
          />
        </Field>

        {d.customer_id === '__baru' && (
          <div className="grid gap-4 rounded-[12px] bg-indigo-soft/60 p-4 sm:col-span-2 sm:grid-cols-3">
            <Field label="Nama customer baru" htmlFor="cb-nama">
              <Input id="cb-nama" required value={baru.nama} onChange={(e) => setBaru({ ...baru, nama: e.target.value })} />
            </Field>
            <Field label="Kota" htmlFor="cb-kota">
              <Input
                id="cb-kota"
                value={baru.kota}
                onChange={(e) => setBaru({ ...baru, kota: e.target.value })}
                onBlur={(e) => usulKode(e.target.value.trim())}
              />
            </Field>
            <Field label="No. WhatsApp" htmlFor="cb-wa">
              <Input id="cb-wa" inputMode="tel" placeholder="08…" value={baru.no_wa} onChange={(e) => setBaru({ ...baru, no_wa: e.target.value })} />
            </Field>
          </div>
        )}

        <Field label="Tanggal order" htmlFor="tgl">
          <Input id="tgl" type="date" required value={d.tgl_order} onChange={(e) => set('tgl_order', e.target.value)} />
        </Field>
        <Field label="Target selesai" htmlFor="target">
          <Input id="target" type="date" value={d.target_selesai} onChange={(e) => set('target_selesai', e.target.value)} />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" value={d.status} onChange={(e) => set('status', e.target.value)}>
            {STATUS_ORDER.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Biaya maklun per pcs" htmlFor="maklun" hint="Hanya dipakai kalau HPP per pcs belum diisi (HPP sudah termasuk jahit).">
          <InputRupiah id="maklun" value={d.biaya_maklun_per_pcs} onNilai={(v) => set('biaya_maklun_per_pcs', v)} />
        </Field>
        <Field label="Catatan" htmlFor="catatan" className="sm:col-span-2">
          <Textarea id="catatan" value={d.catatan} onChange={(e) => set('catatan', e.target.value)} />
        </Field>
      </section>

      <datalist id="daftar-bahan">
        {daftarBahan.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      {d.items.map((it, i) => {
        const pcs = it.ukuran.reduce((a, r) => a + r.qty, 0)
        const sub = it.ukuran.reduce((a, r) => a + r.qty * r.harga_satuan, 0)
        const hppItem = pcs * it.hpp_per_pcs
        const standar = hppStandar[it.lengan] ?? 0
        return (
          <section key={it.key} className="panel p-4 sm:p-5" aria-labelledby={`item-${it.key}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id={`item-${it.key}`} className="text-lg font-semibold">
                {it.nama_barang.trim() || `Item ${i + 1}`}
              </h2>
              <div className="flex gap-1">
                <button
                  type="button"
                  className={kelasTombol('polos', 'min-h-11 px-3 text-sm')}
                  onClick={() => setD((x) => ({ ...x, items: [...x.items.slice(0, i + 1), { ...structuredClone(it), key: kunci(), warna: '' }, ...x.items.slice(i + 1)] }))}
                >
                  <Copy size={15} aria-hidden /> Duplikat
                </button>
                {d.items.length > 1 && (
                  <button
                    type="button"
                    className={kelasTombol('polos', 'min-h-11 px-3 text-sm text-keluar hover:bg-keluar-soft')}
                    onClick={() => setD((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))}
                  >
                    <Trash2 size={15} aria-hidden /> Hapus
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Nama barang / desain" htmlFor={`nb-${it.key}`} className="sm:col-span-2">
                <Input
                  id={`nb-${it.key}`}
                  required
                  placeholder="mis. MARCOS"
                  value={it.nama_barang}
                  onChange={(e) => setItem(i, { nama_barang: e.target.value })}
                  onBlur={() => isiHargaTerakhir(i)}
                />
              </Field>
              <Field label="Warna" htmlFor={`w-${it.key}`}>
                <Input id={`w-${it.key}`} placeholder="mis. Hitam" value={it.warna} onChange={(e) => setItem(i, { warna: e.target.value })} />
              </Field>
              <Field label="Lengan" htmlFor={`l-${it.key}`}>
                <Select
                  id={`l-${it.key}`}
                  value={it.lengan}
                  onChange={(e) => {
                    const lama = hppStandar[it.lengan] ?? 0
                    const baru = hppStandar[e.target.value] ?? 0
                    // HPP ikut lengan, kecuali sudah diubah manual
                    const ikut = !it.hpp_per_pcs || it.hpp_per_pcs === lama
                    setItem(i, { lengan: e.target.value, ...(ikut && baru ? { hpp_per_pcs: baru } : {}) })
                  }}
                >
                  {LENGAN.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Bahan" htmlFor={`b-${it.key}`} className="sm:col-span-2">
                <Input
                  id={`b-${it.key}`}
                  list="daftar-bahan"
                  placeholder="mis. COMBAD 20S-BIOWASH"
                  value={it.bahan}
                  onChange={(e) => setItem(i, { bahan: e.target.value })}
                  onBlur={() => isiHargaTerakhir(i)}
                />
              </Field>
              <Field
                label="HPP per pcs"
                htmlFor={`hpp-${it.key}`}
                className="sm:col-span-2"
                hint={
                  !it.hpp_per_pcs && standar ? (
                    <button type="button" className="font-semibold text-indigo hover:underline" onClick={() => setItem(i, { hpp_per_pcs: standar })}>
                      Pakai HPP standar {rupiah(standar)}
                    </button>
                  ) : (
                    'Kain + rib + jahit. Terisi dari HPP standar di Pengaturan, bisa diubah.'
                  )
                }
              >
                <InputRupiah id={`hpp-${it.key}`} value={it.hpp_per_pcs} onNilai={(v) => setItem(i, { hpp_per_pcs: v })} />
              </Field>
              <SamakanHarga onTerapkan={(h) => setItem(i, { ukuran: it.ukuran.map((r) => ({ ...r, harga_satuan: h })) })} />
            </div>

            <div className="mt-5">
              <div className="hidden grid-cols-[4.5rem_1fr_1.4fr_1fr_2.5rem] gap-3 px-1 pb-2 text-xs font-semibold text-muted sm:grid">
                <span>Ukuran</span>
                <span>Jumlah (pcs)</span>
                <span>Harga satuan</span>
                <span className="text-right">Subtotal</span>
                <span />
              </div>
              <ul className="flex flex-col gap-2">
                {it.ukuran.map((r, u) => (
                  <li
                    key={u}
                    className="grid grid-cols-[4.5rem_1fr_1.6fr] items-center gap-x-3 gap-y-1 rounded-[10px] bg-ground/70 p-2 sm:grid-cols-[4.5rem_1fr_1.4fr_1fr_2.5rem] sm:bg-transparent sm:p-0"
                  >
                    {UKURAN_STANDAR.includes(r.ukuran as (typeof UKURAN_STANDAR)[number]) ? (
                      <span className="label-ukuran">{r.ukuran}</span>
                    ) : (
                      <input
                        aria-label="Nama ukuran"
                        className="field-input h-11 px-2 text-center font-semibold uppercase"
                        value={r.ukuran}
                        placeholder="3XL"
                        onChange={(e) => setUkuran(i, u, { ukuran: e.target.value.toUpperCase() })}
                      />
                    )}
                    <input
                      aria-label={`Jumlah ukuran ${r.ukuran}`}
                      inputMode="numeric"
                      className="field-input angka text-right"
                      value={r.qty || ''}
                      placeholder="0"
                      onChange={(e) => setUkuran(i, u, { qty: Number(e.target.value.replace(/[^\d]/g, '') || 0) })}
                    />
                    <InputRupiah aria-label={`Harga ukuran ${r.ukuran}`} value={r.harga_satuan} onNilai={(v) => setUkuran(i, u, { harga_satuan: v })} />
                    <span className="angka col-span-2 col-start-2 text-right text-sm text-muted sm:col-span-1 sm:col-start-auto sm:text-base sm:text-ink">
                      <span className="sm:hidden">Subtotal </span>
                      {rupiah(r.qty * r.harga_satuan)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setItem(i, { ukuran: it.ukuran.filter((_, k) => k !== u) })}
                      className="hidden size-11 items-center justify-center rounded-md text-faint hover:bg-keluar-soft hover:text-keluar sm:flex"
                      aria-label={`Hapus ukuran ${r.ukuran}`}
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={kelasTombol('polos', 'mt-2 min-h-11 px-3 text-sm')}
                onClick={() => setItem(i, { ukuran: [...it.ukuran, { ukuran: '', qty: 0, harga_satuan: it.ukuran.at(-1)?.harga_satuan ?? 0 }] })}
              >
                <Plus size={15} aria-hidden /> Tambah ukuran
              </button>
            </div>

            <div className="mt-3 flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-line pt-3 text-sm">
              <span>
                <span className="text-muted">Total </span>
                <span className="angka font-semibold">{pcs}</span> <span className="text-muted">pcs</span>
              </span>
              <span className="angka font-semibold">{rupiah(sub)}</span>
              {it.hpp_per_pcs > 0 && (
                <>
                  <span className="angka">
                    <span className="text-muted">HPP </span>
                    {rupiah(hppItem)}
                  </span>
                  <span className={`angka font-semibold ${sub - hppItem < 0 ? 'text-keluar' : 'text-masuk'}`}>
                    <span className="font-normal text-muted">Untung kotor </span>
                    {rupiah(sub - hppItem)}
                  </span>
                </>
              )}
            </div>
          </section>
        )
      })}

      <button type="button" className={kelasTombol('kedua', 'self-start')} onClick={() => setD((x) => ({ ...x, items: [...x.items, itemKosong(hppStandar)] }))}>
        <Plus size={18} aria-hidden /> Tambah item
      </button>

      <PesanHasil hasil={hasil} />

      <div className="sticky bottom-20 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-sm sm:mx-0 sm:rounded-[14px] sm:border lg:bottom-4">
        <div>
          <p className="text-xs text-muted">
            <span className="angka">{ringkas.pcs}</span> pcs
          </p>
          <p className="angka text-lg font-bold">{rupiah(ringkas.tagihan)}</p>
          {ringkas.adaHpp && (
            <p className="angka text-xs text-muted">
              HPP {rupiah(ringkas.hpp)} · untung kotor{' '}
              <span className={ringkas.tagihan - ringkas.hpp < 0 ? 'font-semibold text-keluar' : 'font-semibold text-masuk'}>{rupiah(ringkas.tagihan - ringkas.hpp)}</span>
            </p>
          )}
        </div>
        <TombolKirim>{awal.id ? 'Simpan perubahan' : 'Simpan order'}</TombolKirim>
      </div>
    </Formulir>
  )
}

function SamakanHarga({ onTerapkan }: { onTerapkan: (h: number) => void }) {
  const [h, setH] = useState(0)
  return (
    <div className="flex flex-col gap-1.5 sm:col-span-2">
      <span className="text-sm font-semibold">Samakan harga semua ukuran</span>
      <div className="flex gap-2">
        <InputRupiah className="flex-1" aria-label="Harga untuk semua ukuran" value={h} onNilai={setH} />
        <button type="button" className={kelasTombol('kedua')} disabled={!h} onClick={() => onTerapkan(h)}>
          Terapkan
        </button>
      </div>
    </div>
  )
}
