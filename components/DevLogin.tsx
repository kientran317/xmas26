import { devLoginEnabled } from '@/lib/session'

/** Chỉ hiện khi chạy thử trên máy với DEV_LOGIN=1. Không bao giờ hiện trên bản deploy. */
export function DevLogin({ admin = false }: { admin?: boolean }) {
  if (!devLoginEnabled()) return null
  return (
    <div className="dev-box">
      <strong>Chạy thử trên máy: đăng nhập giả{admin ? ' (quản trò)' : ''}</strong>
      <form action="/auth/dev" method="post">
        <input className="in" name="sub" placeholder="Mã tài khoản bất kỳ, ví dụ an" required aria-label="Mã tài khoản thử" />
        {admin && <input type="hidden" name="admin" value="1" />}
        <button className="btn-small" type="submit">Vào</button>
      </form>
    </div>
  )
}
