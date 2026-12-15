import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/** Keluarkan sesi lalu kembali ke halaman masuk (dipakai untuk akun nonaktif). */
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  await supabase.auth.signOut()
  const url = request.nextUrl.clone()
  url.pathname = '/login'
  url.search = request.nextUrl.searchParams.has('nonaktif') ? '?nonaktif=1' : ''
  return NextResponse.redirect(url)
}
