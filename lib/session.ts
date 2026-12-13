// Phiên đăng nhập: cookie httpOnly chứa JWT ký bằng SESSION_SECRET.
// Chỉ lưu mã `sub` của tài khoản Google và mốc hết hạn quyền quản trò; không lưu email.

import { createHmac } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

export const SESSION_COOKIE = 'ctdq_phien'
export const FLOW_COOKIE = 'ctdq_dang_nhap'
const SESSION_DAYS = 60
const ADMIN_HOURS = 12

export interface Session {
  sub: string
  /** Mốc (ms) tới khi quyền quản trò còn hiệu lực; 0 nếu không phải quản trò. */
  adminUntil: number
}

/**
 * Khoá ký phiên. Ưu tiên SESSION_SECRET; nếu không đặt, suy ra từ GOOGLE_CLIENT_SECRET
 * (cũng là bí mật chỉ máy chủ biết), để người triển khai chỉ phải dán một mã bí mật.
 */
export function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET
  if (s && s.length >= 16) return new TextEncoder().encode(s)
  const g = process.env.GOOGLE_CLIENT_SECRET
  if (g && g.length >= 16) return new Uint8Array(createHmac('sha256', g).update('ctdq-phien-v1').digest())
  if (process.env.NODE_ENV === 'production')
    throw new Error('Thiếu SESSION_SECRET hoặc GOOGLE_CLIENT_SECRET để ký phiên đăng nhập.')
  return new TextEncoder().encode('chi-dung-khi-chay-thu-tren-may-khong-dung-that')
}

export async function sign(payload: Record<string, unknown>, maxAgeSec: number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAgeSec)
    .sign(secret())
}

export async function verify<T>(token: string | undefined): Promise<T | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    return payload as T
  } catch {
    return null
  }
}

const cookieBase = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
})

export async function getSession(): Promise<Session | null> {
  const store = await cookies()
  const p = await verify<{ sub?: string; adm?: number }>(store.get(SESSION_COOKIE)?.value)
  if (!p?.sub) return null
  return { sub: p.sub, adminUntil: typeof p.adm === 'number' ? p.adm : 0 }
}

export function isAdmin(s: Session | null): s is Session {
  return !!s && s.adminUntil > Date.now()
}

export async function setSession(sub: string, admin: boolean) {
  const store = await cookies()
  const prev = await getSession()
  // Đăng nhập lại cùng tài khoản thì giữ quyền quản trò còn hạn.
  const adm = admin ? Date.now() + ADMIN_HOURS * 3600_000 : prev?.sub === sub ? prev.adminUntil : 0
  const token = await sign({ sub, adm }, SESSION_DAYS * 86400)
  store.set(SESSION_COOKIE, token, { ...cookieBase(), maxAge: SESSION_DAYS * 86400 })
}

export async function clearSession() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

export const flowCookieOptions = () => ({ ...cookieBase(), maxAge: 600 })

export function devLoginEnabled() {
  return process.env.DEV_LOGIN === '1' && process.env.NODE_ENV !== 'production'
}
