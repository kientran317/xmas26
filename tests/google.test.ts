import { afterEach, describe, expect, it } from 'vitest'
import { buildAuthUrl, isAdminEmail } from '@/lib/google'

const base = { clientId: 'cid', redirectUri: 'https://app.test/auth/callback', state: 's', nonce: 'n', verifier: 'v'.repeat(43) }

describe('Đăng nhập Google', () => {
  it('người chơi chỉ xin scope openid', () => {
    const u = new URL(buildAuthUrl({ ...base, mode: 'player' }))
    expect(u.searchParams.get('scope')).toBe('openid')
    expect(u.searchParams.get('code_challenge_method')).toBe('S256')
    expect(u.searchParams.get('nonce')).toBe('n')
  })

  it('trang quản trò xin thêm email, không gì khác', () => {
    const u = new URL(buildAuthUrl({ ...base, mode: 'admin' }))
    expect(u.searchParams.get('scope')).toBe('openid email')
  })
})

describe('Kiểm tra tài khoản quản trò', () => {
  const prev = process.env.ADMIN_EMAIL
  afterEach(() => {
    process.env.ADMIN_EMAIL = prev
  })

  it('chỉ nhận email đã xác minh và trùng ADMIN_EMAIL (không phân biệt hoa thường)', () => {
    process.env.ADMIN_EMAIL = 'quan-tro@example.com'
    expect(isAdminEmail({ sub: '1', email: 'Quan-Tro@Example.com', emailVerified: true })).toBe(true)
    expect(isAdminEmail({ sub: '1', email: 'quan-tro@example.com', emailVerified: false })).toBe(false)
    expect(isAdminEmail({ sub: '1', email: 'nguoi-khac@gmail.com', emailVerified: true })).toBe(false)
    expect(isAdminEmail({ sub: '1', emailVerified: true })).toBe(false)
  })

  it('từ chối mọi tài khoản khi chưa đặt ADMIN_EMAIL', () => {
    delete process.env.ADMIN_EMAIL
    expect(isAdminEmail({ sub: '1', email: 'quan-tro@example.com', emailVerified: true })).toBe(false)
  })
})

describe('Khoá ký phiên', () => {
  const keep = { s: process.env.SESSION_SECRET, g: process.env.GOOGLE_CLIENT_SECRET }
  afterEach(() => {
    process.env.SESSION_SECRET = keep.s
    process.env.GOOGLE_CLIENT_SECRET = keep.g
  })

  it('ưu tiên SESSION_SECRET, nếu không có thì suy ra từ GOOGLE_CLIENT_SECRET, khác chính mã đó', async () => {
    const { secret } = await import('@/lib/session')
    process.env.SESSION_SECRET = 'mot-chuoi-bi-mat-du-dai-1234'
    expect(new TextDecoder().decode(secret())).toBe('mot-chuoi-bi-mat-du-dai-1234')
    delete process.env.SESSION_SECRET
    process.env.GOOGLE_CLIENT_SECRET = 'GOCSPX-gia-lap-cho-test-0000'
    const k = secret()
    expect(k).toHaveLength(32)
    expect(new TextDecoder().decode(k)).not.toContain('GOCSPX')
    process.env.GOOGLE_CLIENT_SECRET = 'GOCSPX-gia-lap-cho-test-0001'
    expect(Buffer.from(secret()).equals(Buffer.from(k))).toBe(false)
  })
})
