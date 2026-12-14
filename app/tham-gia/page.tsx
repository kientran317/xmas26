import { getMe } from '@/lib/data'
import { Back, Check, Google, StarLine } from '@/components/icons'
import { JoinForm, Gets } from '@/components/JoinForm'
import { DevLogin } from '@/components/DevLogin'

export const metadata = { title: 'Tham gia · Secret Santa' }

const ERRORS: Record<string, string> = {
  'dang-nhap': 'Đăng nhập Google chưa thành công. Thử lại nhé.',
  'chua-cau-hinh': 'App chưa được cấu hình đăng nhập Google. Báo quản trò nhé.',
}

export default async function Page({ searchParams }: { searchParams: Promise<{ loi?: string }> }) {
  const [{ session, game, me }, sp] = await Promise.all([getMe(), searchParams])
  const error = sp.loi ? ERRORS[sp.loi] : undefined

  if (me) return <NicknameScreen nickname={me.nickname} budget={game!.budget} hung={me.hung} phase={game!.phase} />

  return (
    <div className="screen" style={{ padding: 0, gap: 0 }}>
      <header style={{ padding: '16px 20px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <a className="back" href="/"><Back /> Cây thông</a>
        <h1 className="h-lg">Tham gia đổi quà</h1>
        <p className="muted-d" style={{ fontSize: 14 }}>
          Nhập tên thật để mọi người biết ai đang chơi. Nickname của bạn được giữ kín cho tới buổi tặng quà.
        </p>
      </header>
      <main className="join-main" style={{ margin: 0, minHeight: 'calc(100dvh - 190px)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="label">Bước 1</div>
          {session ? (
            <div className="step-ok">
              <span><Check /> Đã đăng nhập bằng Google</span>
              <form action="/auth/dang-xuat?sau=/tham-gia" method="post">
                <button className="linkbtn" style={{ color: 'var(--pine-900)' }}>Đổi tài khoản</button>
              </form>
            </div>
          ) : (
            <a className="gbtn" href="/auth/google"><Google /> Đăng nhập bằng Google</a>
          )}
          <div className="muted">App không lấy tên, email hay ảnh từ Google, chỉ dùng để nhận ra bạn khi vào lại.</div>
          {error && <div className="err" role="alert">{error}</div>}
          {!session && <DevLogin />}
        </div>

        {!session ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label htmlFor="ten" className="label">Bước 2 · Tên của bạn</label>
              <input id="ten" className="in" disabled placeholder="Đăng nhập Google trước nhé" />
            </div>
            <Gets />
            <button className="btn" disabled style={{ marginTop: 'auto' }}>Tham gia</button>
          </>
        ) : game?.phase === 'join' ? (
          <JoinForm />
        ) : (
          <div className="warn" role="status">
            Quản trò đã rút thiệp nên không tham gia thêm được. Nếu bạn đã tham gia bằng tài khoản Google khác, bấm Đổi tài khoản.
          </div>
        )}
      </main>
    </div>
  )
}

function NicknameScreen({ nickname, budget, hung, phase }: { nickname: string; budget: string; hung: boolean; phase: string }) {
  const [a, ...rest] = nickname.split(' ')
  return (
    <main className="screen" style={{ alignItems: 'center', gap: 20, paddingTop: 0 }}>
      <div aria-hidden style={{ width: 3, height: 84, background: 'var(--star)' }} />
      <div className="nick-card">
        <div aria-hidden style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--pine-900)' }} />
        <div className="label">Nickname của bạn là</div>
        <h1>{a}<br />{rest.join(' ')}</h1>
        <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <StarLine size={16} /> App chọn ngẫu nhiên, không đổi được
        </div>
      </div>
      <p className="muted-d" style={{ marginTop: 8, maxWidth: 310, fontSize: 15, textAlign: 'center' }}>
        Giữ kín nickname này cho tới buổi tặng quà nhé.
      </p>
      {phase === 'join' ? (
        <>
          <div className="info" style={{ width: '100%' }}>
            <strong>{hung ? 'Thiệp của bạn đã treo trên cây' : 'Bước tiếp theo: viết thiệp'}</strong>
            <span className="muted-d">
              Ghi 3 món quà bạn mong muốn được nhận, quà khoảng {budget}. Người tặng sẽ chọn 1 món, hoặc hơn nếu ngân sách cho phép. Lần sau chỉ cần đăng nhập Google là vào lại đúng thiệp.
            </span>
          </div>
          <a className="btn" href="/thiep" style={{ marginTop: 'auto', width: '100%' }}>
            {hung ? 'Sửa thiệp' : 'Viết thiệp ngay'}
          </a>
        </>
      ) : (
        <a className="btn" href="/la-tham" style={{ marginTop: 'auto', width: '100%' }}>Xem thiệp bạn tặng</a>
      )}
      <a className="back" href="/" style={{ alignSelf: 'center' }}>Về cây thông</a>
    </main>
  )
}
