// Đăng nhập Google theo OpenID Connect (authorization code + PKCE).
// Người chơi: chỉ scope `openid`. Trang quản trò: `openid email`.

import { createRemoteJWKSet, jwtVerify } from 'jose'
import { createHash, randomBytes } from 'node:crypto'

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

export type LoginMode = 'player' | 'admin'

export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) return null
  return { clientId, clientSecret }
}

export const randomToken = () => randomBytes(32).toString('base64url')
export const pkceChallenge = (verifier: string) =>
  createHash('sha256').update(verifier).digest('base64url')

export function scopeFor(mode: LoginMode) {
  return mode === 'admin' ? 'openid email' : 'openid'
}

export function buildAuthUrl(opts: {
  clientId: string
  redirectUri: string
  mode: LoginMode
  state: string
  nonce: string
  verifier: string
}) {
  const u = new URL(AUTH_URL)
  u.searchParams.set('client_id', opts.clientId)
  u.searchParams.set('redirect_uri', opts.redirectUri)
  u.searchParams.set('response_type', 'code')
  u.searchParams.set('scope', scopeFor(opts.mode))
  u.searchParams.set('state', opts.state)
  u.searchParams.set('nonce', opts.nonce)
  u.searchParams.set('code_challenge', pkceChallenge(opts.verifier))
  u.searchParams.set('code_challenge_method', 'S256')
  u.searchParams.set('prompt', 'select_account')
  return u.toString()
}

export interface GoogleIdentity {
  sub: string
  email?: string
  emailVerified: boolean
}

export async function exchangeCode(opts: {
  clientId: string
  clientSecret: string
  redirectUri: string
  code: string
  verifier: string
  nonce: string
}): Promise<GoogleIdentity> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: opts.code,
      client_id: opts.clientId,
      client_secret: opts.clientSecret,
      redirect_uri: opts.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: opts.verifier,
    }),
  })
  if (!res.ok) throw new Error(`Google từ chối mã đăng nhập (${res.status})`)
  const body = (await res.json()) as { id_token?: string }
  if (!body.id_token) throw new Error('Google không trả id_token')
  const { payload } = await jwtVerify(body.id_token, JWKS, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: opts.clientId,
  })
  if (payload.nonce !== opts.nonce) throw new Error('nonce không khớp')
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('Thiếu sub')
  return {
    sub: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
  }
}

export function isAdminEmail(id: GoogleIdentity): boolean {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return !!admin && id.emailVerified && id.email?.trim().toLowerCase() === admin
}

export function appOrigin(reqUrl: string) {
  return process.env.APP_URL?.replace(/\/$/, '') || new URL(reqUrl).origin
}
