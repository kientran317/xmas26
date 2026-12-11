import { NextResponse, type NextRequest } from 'next/server'
import { appOrigin } from '@/lib/google'
import { SESSION_COOKIE } from '@/lib/session'

// POST /auth/dang-xuat?sau=/tham-gia  -> xoá phiên rồi chuyển về trang `sau`.
export async function POST(req: NextRequest) {
  const after = req.nextUrl.searchParams.get('sau')
  const path = after && /^\/[a-z0-9\-/?=]*$/i.test(after) ? after : '/'
  const res = NextResponse.redirect(new URL(path, appOrigin(req.url)), 303)
  res.cookies.delete(SESSION_COOKIE)
  return res
}
