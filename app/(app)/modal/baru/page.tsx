import { wajibPemilik } from '@/lib/auth'
import { Judul } from '@/components/ui'
import { FormModal } from './form'

export const metadata = { title: 'Catat modal usaha' }

export default async function ModalBaru() {
  await wajibPemilik()
  return (
    <div className="mx-auto max-w-2xl">
      <Judul judul="Catat modal usaha" kembali="/modal" sub="Pengeluaran untuk membangun usaha, bukan untuk satu order tertentu." />
      <FormModal />
    </div>
  )
}
