'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Hasil } from '@/lib/hasil'

export async function masuk(_: Hasil, fd: FormData): Promise<Hasil> {
  const email = String(fd.get('email') ?? '').trim()
  const password = String(fd.get('password') ?? '')
  if (!email || !password) return { ok: false, pesan: 'Isi email dan password.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    return {
      ok: false,
      pesan: /invalid/i.test(error.message) ? 'Email atau password salah.' : 'Gagal masuk. Periksa koneksi lalu coba lagi.',
    }
  }
  const lanjut = String(fd.get('lanjut') ?? '')
  redirect(lanjut.startsWith('/') && !lanjut.startsWith('//') ? lanjut : '/')
}
