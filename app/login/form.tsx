'use client'

import { useActionState } from 'react'
import { Field, Input } from '@/components/ui'
import { PesanHasil, TombolKirim, Formulir } from '@/components/form'
import { masuk } from './actions'

export function FormMasuk({ lanjut }: { lanjut?: string }) {
  const [hasil, aksi] = useActionState(masuk, null)
  return (
    <Formulir aksi={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="lanjut" value={lanjut ?? ''} />
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <PesanHasil hasil={hasil} />
      <TombolKirim className="mt-1 w-full">Masuk</TombolKirim>
    </Formulir>
  )
}
