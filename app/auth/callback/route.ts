import { NextResponse, type NextRequest } from 'next/server'
import { appOrigin, exchangeCode, googleConfig, isAdminEmail, type LoginMode } from '@/lib/google'
import { FLOW_COOKIE, setSession, verify } from '@/lib/session'
import { getDb } from '@/lib/db'
import { findPlayer, rememberAdmin } from '@/lib/game'

export async function GET(req: NextRequest) {
  const origin = appOrigin(req.url)
  const flow = await verify<{ state: string; nonce: string; verifier: string; mode: LoginMode }>(
    req.cookies.get(FLOW_COOKIE)?.value,
  )
  const back = (path: string) => {
    const res = NextResponse.redirect(new URL(path, origin))
    res.cookies.delete(FLOW_COOKIE)
    return res
  }
  const failPath = flow?.mode === 'admin' ? '/quan-tro' : '/tham-gia'
  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')
  const cfg = googleConfig()
  if (!flow || !code || !state || state !== flow.state || !cfg) {
    return back(`${failPath}?loi=dang-nhap`)
  }

  let identity
  try {
    identity = await exchangeCode({
      clientId: cfg.clientId,
      clientSecret: cfg.clientSecret,
      redirectUri: `${origin}/auth/callback`,
      code,
      verifier: flow.verifier,
      nonce: flow.nonce,
    })
  } catch (e) {
    console.error('Đăng nhập Google lỗi:', e)
    return back(`${failPath}?loi=dang-nhap`)
  }

  if (flow.mode === 'admin') {
    // Email chỉ dùng để so sánh, không lưu.
    if (!isAdminEmail(identity)) return back('/quan-tro?loi=khong-phai-quan-tro')
    await setSession(identity.sub, true)
    await rememberAdmin(await getDb(), identity.sub)
    return back('/quan-tro')
  }

  await setSession(identity.sub, false)
  const db = await getDb()
  const player = await findPlayer(db, identity.sub)
  return back(player ? '/' : '/tham-gia')
}
