import { NextResponse, type NextRequest } from 'next/server'
import { appOrigin, buildAuthUrl, googleConfig, randomToken, type LoginMode } from '@/lib/google'
import { FLOW_COOKIE, flowCookieOptions, sign } from '@/lib/session'

// GET /auth/google?vai=quan-tro  -> đăng nhập quản trò (openid email)
// GET /auth/google               -> đăng nhập người chơi (chỉ openid)
export async function GET(req: NextRequest) {
  const mode: LoginMode = req.nextUrl.searchParams.get('vai') === 'quan-tro' ? 'admin' : 'player'
  const origin = appOrigin(req.url)
  const cfg = googleConfig()
  if (!cfg) {
    return NextResponse.redirect(
      new URL(mode === 'admin' ? '/quan-tro?loi=chua-cau-hinh' : '/tham-gia?loi=chua-cau-hinh', origin),
    )
  }
  const state = randomToken()
  const nonce = randomToken()
  const verifier = randomToken()
  const redirectUri = `${origin}/auth/callback`
  const res = NextResponse.redirect(
    buildAuthUrl({ clientId: cfg.clientId, redirectUri, mode, state, nonce, verifier }),
  )
  res.cookies.set(FLOW_COOKIE, await sign({ state, nonce, verifier, mode }, 600), flowCookieOptions())
  return res
}
