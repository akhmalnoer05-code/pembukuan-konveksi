'use client'

import { useActionState, useMemo, useState } from 'react'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { Field, Input, Select, Textarea, kelasTombol } from '@/components/ui'
import { FotoNota, InputRupiah, PesanHasil, TombolKirim, Formulir } from '@/components/form'
import { JENIS_BAHAN, JENIS_SUPPLIER } from '@/lib/konstanta'
import { angka, hariIni, parseDesimal, rupiah } from '@/lib/format'
import type { Hasil } from '@/lib/hasil'
import { simpanPembelian } from '../actions'

type Baris = { key: string; jenis: string; bahan: string; warna: string; label: string; satuan: string; jumlah: string; harga: number }

const k = () => Math.random().toString(36).slice(2)
const barisBaru = (b?: Partial<Baris>): Baris => ({ key: k(), jenis: 'kain', bahan: '', warna: '', label: 'Rol 1', satuan: 'kg', jumlah: '', harga: 0, ...b })

export function FormBarangMasuk({
  suppliers,
  daftarBahan,
  kembaliOrder,
  tglOrder,
  kodeOrder,
}: {
  suppliers: { id: string; nama: string }[]
  daftarBahan: string[]
  kembaliOrder?: string
  tglOrder?: string
  kodeOrder?: string
}) {
  const [hasil, aksi] = useActionState<Hasil, FormData>(simpanPembelian, null)
  const [supplierId, setSupplierId] = useState('')
  const [supplierBaru, setSupplierBaru] = useState({ nama: '', jenis: 'kain' })
  const [kepala, setKepala] = useState({ tgl: tglOrder ?? hariIni(), no_nota: '', status_bayar: 'lunas', catatan: '' })
  const [baris, setBaris] = useState<Baris[]>([barisBaru()])

  const ubah = (i: number, p: Partial<Baris>) => setBaris((b) => b.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const total = useMemo(() => baris.reduce((a, b) => a + b.harga, 0), [baris])
  const totalKg = useMemo(() => baris.filter((b) => b.satuan === 'kg').reduce((a, b) => a + parseDesimal(b.jumlah), 0), [baris])

  function tambahRol(i: number) {
    const src = baris[i]
    const nomor = baris.filter((b) => b.bahan === src.bahan && b.warna === src.warna && b.jenis === 'kain').length + 1
    setBaris((b) => [...b.slice(0, i + 1), barisBaru({ ...src, key: k(), label: `Rol ${nomor}`, jumlah: '', harga: 0 }), ...b.slice(i + 1)])
  }

  const payload = JSON.stringify({
    ...kepala,
    supplier_id: supplierId === '__baru' ? '' : supplierId,
    supplier_baru: supplierId === '__baru' ? supplierBaru : null,
    baris: baris.map((b) => ({ ...b, jumlah_awal: parseDesimal(b.jumlah) })),
  })

  return (
    <Formulir aksi={aksi} className="flex flex-col gap-5">
      <input type="hidden" name="payload" value={payload} />
      {kembaliOrder && <input type="hidden" name="kembali_order" value={kembaliOrder} />}
      <datalist id="bahan-list">
        {daftarBahan.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      <section className="panel grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <Field label="Supplier" htmlFor="supplier">
          <Select id="supplier" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">Tanpa supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
            <option value="__baru">+ Supplier baru</option>
          </Select>
        </Field>
        <Field
          label="Tanggal beli"
          htmlFor="tgl"
          hint={
            tglOrder ? (
              <>
                Mengikuti tanggal order {kodeOrder}. Ubah kalau notanya beda tanggal.{' '}
                {kepala.tgl !== hariIni() && (
                  <button type="button" className="font-semibold text-indigo hover:underline" onClick={() => setKepala({ ...kepala, tgl: hariIni() })}>
                    Pakai hari ini
                  </button>
                )}
              </>
            ) : (
              'Sesuaikan dengan tanggal di nota.'
            )
          }
        >
          <Input id="tgl" type="date" value={kepala.tgl} onChange={(e) => setKepala({ ...kepala, tgl: e.target.value })} />
        </Field>
        {supplierId === '__baru' && (
          <div className="grid gap-4 rounded-[12px] bg-indigo-soft/60 p-4 sm:col-span-2 sm:grid-cols-2">
            <Field label="Nama supplier baru" htmlFor="sb-nama">
              <Input id="sb-nama" required value={supplierBaru.nama} onChange={(e) => setSupplierBaru({ ...supplierBaru, nama: e.target.value })} />
            </Field>
            <Field label="Jenis" htmlFor="sb-jenis">
              <Select id="sb-jenis" value={supplierBaru.jenis} onChange={(e) => setSupplierBaru({ ...supplierBaru, jenis: e.target.value })}>
                {JENIS_SUPPLIER.map((j) => (
                  <option key={j.value} value={j.value}>
                    {j.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}
        <Field label="No. nota" htmlFor="no-nota">
          <Input id="no-nota" value={kepala.no_nota} onChange={(e) => setKepala({ ...kepala, no_nota: e.target.value })} />
        </Field>
        <Field label="Pembayaran ke supplier" htmlFor="status-bayar">
          <Select id="status-bayar" value={kepala.status_bayar} onChange={(e) => setKepala({ ...kepala, status_bayar: e.target.value })}>
            <option value="lunas">Lunas</option>
            <option value="belum_lunas">Belum lunas</option>
          </Select>
        </Field>
      </section>

      <section className="panel p-4 sm:p-5">
        <h2 className="text-lg font-semibold">Isi nota</h2>
        <p className="mb-4 text-sm text-muted">Satu baris untuk satu rol kain. Isi berat dan harga sesuai rol itu, karena tiap rol bisa berbeda. Kalau berat belum ditimbang, pilih satuan rol.</p>
        <ul className="flex flex-col gap-3">
          {baris.map((b, i) => {
            const qty = parseDesimal(b.jumlah)
            return (
              <li key={b.key} className="rounded-[12px] border border-line p-3 sm:p-4">
                <div className="grid gap-3 sm:grid-cols-6">
                  <Field label="Jenis" htmlFor={`j-${b.key}`}>
                    <Select
                      id={`j-${b.key}`}
                      value={b.jenis}
                      onChange={(e) => ubah(i, { jenis: e.target.value, satuan: e.target.value === 'lainnya' ? 'pcs' : 'kg', label: e.target.value === 'kain' ? b.label || 'Rol 1' : '' })}
                    >
                      {JENIS_BAHAN.map((j) => (
                        <option key={j.value} value={j.value}>
                          {j.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Bahan" htmlFor={`b-${b.key}`} className="sm:col-span-2">
                    <Input id={`b-${b.key}`} list="bahan-list" required placeholder="mis. COMBAD 20S" value={b.bahan} onChange={(e) => ubah(i, { bahan: e.target.value })} />
                  </Field>
                  <Field label="Warna" htmlFor={`w-${b.key}`}>
                    <Input id={`w-${b.key}`} placeholder="mis. Hitam" value={b.warna} onChange={(e) => ubah(i, { warna: e.target.value })} />
                  </Field>
                  <Field label="Label" htmlFor={`l-${b.key}`} className="sm:col-span-2">
                    <Input id={`l-${b.key}`} placeholder="mis. Rol 1" value={b.label} onChange={(e) => ubah(i, { label: e.target.value })} />
                  </Field>
                  <Field label={b.jenis === 'kain' ? 'Berat rol' : 'Jumlah'} htmlFor={`q-${b.key}`} className="sm:col-span-2">
                    <div className="flex gap-2">
                      <Input id={`q-${b.key}`} inputMode="decimal" required placeholder="mis. 24,5" value={b.jumlah} onChange={(e) => ubah(i, { jumlah: e.target.value })} className="angka text-right" />
                      <Select aria-label="Satuan" value={b.satuan} onChange={(e) => ubah(i, { satuan: e.target.value })} className="w-24 shrink-0">
                        <option value="kg">kg</option>
                        <option value="rol">rol</option>
                        <option value="pcs">pcs</option>
                        <option value="meter">meter</option>
                      </Select>
                    </div>
                  </Field>
                  <Field
                    label={b.jenis === 'kain' ? 'Harga rol ini' : 'Harga total'}
                    htmlFor={`h-${b.key}`}
                    className="sm:col-span-2"
                    hint={qty > 0 && b.harga > 0 ? `${rupiah(b.harga / qty)} per ${b.satuan}` : undefined}
                  >
                    <InputRupiah id={`h-${b.key}`} value={b.harga} onNilai={(v) => ubah(i, { harga: v })} />
                  </Field>
                  <div className="flex items-end gap-1 sm:col-span-2 sm:justify-end">
                    {b.jenis === 'kain' && (
                      <button type="button" className={kelasTombol('polos', 'min-h-11 px-3 text-sm')} onClick={() => tambahRol(i)}>
                        <Copy size={15} aria-hidden /> Rol berikutnya
                      </button>
                    )}
                    {baris.length > 1 && (
                      <button
                        type="button"
                        className={kelasTombol('polos', 'min-h-11 px-3 text-sm text-keluar hover:bg-keluar-soft')}
                        onClick={() => setBaris((x) => x.filter((_, j) => j !== i))}
                      >
                        <Trash2 size={15} aria-hidden /> Hapus
                      </button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
        <button type="button" className={kelasTombol('kedua', 'mt-3')} onClick={() => setBaris((b) => [...b, barisBaru({ jenis: 'rib', label: '', satuan: 'kg' })])}>
          <Plus size={18} aria-hidden /> Tambah baris bahan lain
        </button>
      </section>

      <section className="panel grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <FotoNota name="foto_nota" folder="pembelian" />
        <Field label="Catatan" htmlFor="catatan">
          <Textarea id="catatan" value={kepala.catatan} onChange={(e) => setKepala({ ...kepala, catatan: e.target.value })} />
        </Field>
      </section>

      <PesanHasil hasil={hasil} />

      <div className="sticky bottom-20 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-sm sm:mx-0 sm:rounded-[14px] sm:border lg:bottom-4">
        <div>
          <p className="text-xs text-muted">
            {baris.length} baris{totalKg > 0 ? `, ${angka(totalKg)} kg` : ''}
          </p>
          <p className="angka text-lg font-bold">{rupiah(total)}</p>
        </div>
        <TombolKirim>Simpan nota</TombolKirim>
      </div>
    </Formulir>
  )
}
