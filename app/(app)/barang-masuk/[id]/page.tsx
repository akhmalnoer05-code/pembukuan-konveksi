import { notFound } from 'next/navigation'
import { sesi } from '@/lib/auth'
import { Bagian, Judul, Ringkas, Uang } from '@/components/ui'
import { TombolHapus } from '@/components/form'
import { hapusPembelian, ubahTanggalPembelian } from '../actions'
import { UbahTanggal } from '@/components/ubah-tanggal'
import { TombolStatusBayar } from './status'
import { BarisBahan } from './baris-bahan'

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
        sub={
          <>
            <UbahTanggal tgl={p.tgl} simpan={ubahTanggalPembelian.bind(null, id)} label="Ubah tanggal beli" bolehUbah={bolehUbah} />
            {p.no_nota ? ` · nota ${p.no_nota}` : ''}
            {p.dicatat_oleh ? ` · dicatat ${p.dicatat_oleh}` : ''}
          </>
        }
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
        {bolehUbah && (
          <p className="mb-1 text-sm text-muted">Harga atau berat salah, atau rol baru ditimbang? Klik Ubah di barisnya. Laba order yang memakai bahan itu ikut dihitung ulang.</p>
        )}
        <ul className="divide-y divide-line">
          {(lots ?? []).map((l) => (
            <BarisBahan key={l.id} purchaseId={id} l={l} bolehUbah={bolehUbah} />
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
