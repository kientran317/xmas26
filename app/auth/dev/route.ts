import { NextResponse, type NextRequest } from 'next/server'
import { devLoginEnabled, setSession } from '@/lib/session'
import { getDb } from '@/lib/db'
import { findPlayer, rememberAdmin } from '@/lib/game'

// Chỉ để chạy thử trên máy (DEV_LOGIN=1, không phải production): đăng nhập giả không cần Google.
// POST form: sub=<mã bất kỳ>, admin=1 để vào vai quản trò.
export async function POST(req: NextRequest) {
  if (!devLoginEnabled()) return new NextResponse('Not found', { status: 404 })
  const form = await req.formData()
  const sub = String(form.get('sub') || '').trim()
  if (!sub) return new NextResponse('Thiếu sub', { status: 400 })
  const admin = form.get('admin') === '1'
  await setSession(`dev:${sub}`, admin)
  const db = await getDb()
  if (admin) await rememberAdmin(db, `dev:${sub}`)
  const player = await findPlayer(db, `dev:${sub}`)
  const to = admin ? '/quan-tro' : player ? '/' : '/tham-gia'
  return NextResponse.redirect(new URL(to, req.url), 303)
}
