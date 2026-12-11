import { getAdminData } from '@/lib/data'
import { getSession } from '@/lib/session'
import { AdminBoard } from '@/components/AdminBoard'
import { DevLogin } from '@/components/DevLogin'
import { Google } from '@/components/icons'

export const metadata = { title: 'Bảng quản trò · Cây thông đổi quà' }

const ERRORS: Record<string, string> = {
  'khong-phai-quan-tro': 'Tài khoản Google này không phải tài khoản quản trò, hoặc email chưa được Google xác minh.',
  'dang-nhap': 'Đăng nhập Google chưa thành công. Thử lại nhé.',
  'chua-cau-hinh': 'App chưa có GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET trong biến môi trường.',
}

export default async function Page({ searchParams }: { searchParams: Promise<{ loi?: string }> }) {
  const [data, sp] = await Promise.all([getAdminData(), searchParams])
  if (!data) {
    const s = await getSession()
    const error = sp.loi ? ERRORS[sp.loi] : undefined
    return (
      <div className="admin">
        <header className="admin-head">
          <div>
            <div className="sub">Cây thông đổi quà</div>
            <h1>Bảng quản trò</h1>
          </div>
          <div className="links"><a className="star" href="/">Về cây thông</a></div>
        </header>
        <main className="login-card">
          <h2 style={{ font: '700 22px/1.2 var(--font-display)' }}>Đăng nhập quản trò</h2>
          <p className="muted" style={{ fontSize: 14 }}>
            Chỉ tài khoản Google của quản trò mở được trang này. Riêng ở đây, app xin thêm quyền đọc email để kiểm tra đúng tài khoản; email chỉ dùng để so sánh, không lưu lại.
          </p>
          {s && (
            <p className="muted">Bạn đang đăng nhập với vai người chơi. Đăng nhập lại bằng tài khoản quản trò để mở bảng này.</p>
          )}
          {error && <div className="err" role="alert">{error}</div>}
          <a className="btn" href="/auth/google?vai=quan-tro"><Google /> Đăng nhập Google (quản trò)</a>
          <DevLogin admin />
        </main>
      </div>
    )
  }
  return <AdminBoard board={data.board} blocker={data.blocker} />
}
