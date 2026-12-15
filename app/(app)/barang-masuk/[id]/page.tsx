import { notFound } from 'next/navigation'
import { sesi } from '@/lib/auth'
import { angka, rupiah, tanggalPendek } from '@/lib/format'
import { Bagian, Judul, Lencana, Ringkas, Uang } from '@/components/ui'
import { TombolHapus } from '@/components/form'
import { hapusPembelian } from '../actions'
import { TombolStatusBayar } from './status'

export const metadata = { title: 'Nota barang masuk' }

export default async function DetailBarangMasuk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, pemilik, user } = await sesi()
  const [{ data: p }, { data: lots }] = await Promise.all([
    supabase.from('v_pembelian').select('*').eq('id', id).maybeSingle(),
    supabase.from('v_stok').select('*').eq('purchase_id', id).order('bahan').order('label'),
  ])
  if (!p) notFound()
  const { data: foto } = p.foto_nota ? await supabase.storage.from('nota').createSignedUrl(p.foto_nota, 3600) : { data: null }
  const bolehUbah = pemilik || p.created_by === user.id

  return (
    <>
      <Judul
        kembali="/barang-masuk"
        judul={p.supplier_nama ?? 'Barang masuk'}
        sub={`${tanggalPendek(p.tgl)}${p.no_nota ? ` · nota ${p.no_nota}` : ''}${p.dicatat_oleh ? ` · dicatat ${p.dicatat_oleh}` : ''}`}
        aksi={bolehUbah ? <TombolStatusBayar id={id} status={p.status_bayar} /> : undefined}
      />
      <div className="mb-5">
        <Ringkas
          items={[
            { label: 'Total nota', nilai: <Uang nilai={p.total} /> },
            { label: 'Ke supplier', nilai: p.status_bayar === 'lunas' ? <span className="text-masuk">Lunas</span> : <span className="text-waspada">Belum lunas</span> },
          ]}
        />
      </div>
      <Bagian judul="Isi nota">
        <ul className="divide-y divide-line">
          {(lots ?? []).map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{[l.bahan, l.warna, l.label].filter(Boolean).join(' · ')}</p>
                <p className="angka text-sm text-muted">
                  {angka(l.jumlah_awal)} {l.satuan} · {rupiah(l.harga_per_satuan)}/{l.satuan} · sisa {angka(l.sisa)} {l.satuan}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {Number(l.terpakai) > 0 && <Lencana>terpakai {angka(l.terpakai)}</Lencana>}
                <Uang nilai={l.harga} className="font-semibold" />
              </div>
            </li>
          ))}
        </ul>
      </Bagian>
      {(foto?.signedUrl || p.catatan) && (
        <Bagian judul="Nota & catatan" className="mt-4">
          {p.catatan && <p className="mb-3 text-sm">{p.catatan}</p>}
          {foto?.signedUrl && (
            <a href={foto.signedUrl} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto.signedUrl} alt="Foto nota pembelian" className="max-h-96 rounded-[10px] ring-1 ring-line" />
            </a>
          )}
        </Bagian>
      )}
      {bolehUbah && (
        <div className="mt-8 flex justify-end">
          <TombolHapus aksi={hapusPembelian.bind(null, id)} label="Hapus nota" konfirmasi="Hapus nota dan stoknya?" />
        </div>
      )}
    </>
  )
}
