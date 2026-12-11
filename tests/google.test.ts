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
    process.env.ADMIN_EMAIL = 'kientran317@gmail.com'
    expect(isAdminEmail({ sub: '1', email: 'KienTran317@gmail.com', emailVerified: true })).toBe(true)
    expect(isAdminEmail({ sub: '1', email: 'kientran317@gmail.com', emailVerified: false })).toBe(false)
    expect(isAdminEmail({ sub: '1', email: 'nguoi-khac@gmail.com', emailVerified: true })).toBe(false)
    expect(isAdminEmail({ sub: '1', emailVerified: true })).toBe(false)
  })

  it('từ chối mọi tài khoản khi chưa đặt ADMIN_EMAIL', () => {
    delete process.env.ADMIN_EMAIL
    expect(isAdminEmail({ sub: '1', email: 'kientran317@gmail.com', emailVerified: true })).toBe(false)
  })
})
