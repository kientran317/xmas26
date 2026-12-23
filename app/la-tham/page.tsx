import { redirect } from 'next/navigation'
import { getMe } from '@/lib/data'
import { Alert, Back } from '@/components/icons'
import { GiftReady } from '@/components/GiftReady'
import { MyCardLink } from '@/components/MyCardLink'
import { PHASE_LABEL } from '@/components/Schedule'

export const metadata = { title: 'Thiệp bạn tặng · Secret Santa' }

export default async function Page() {
  const { me, game, assignment } = await getMe()
  if (!me || !game) redirect('/tham-gia')

  const head = (
    <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <a className="back" href="/"><Back /> Cây thông</a>
        <span className="chip-phase">{PHASE_LABEL[game.phase]}</span>
      </div>
      <h1 className="h-lg">Thiệp bạn tặng</h1>
    </header>
  )

  if (!assignment) {
    // Vòng 2 mà chưa mở thiệp: phải mở ở trang chủ (màn đèn chạy) trước.
    const notOpened = game.phase === 'drawn'
    return (
      <main className="screen">
        {head}
        <div className="info">
          <strong>{notOpened ? 'Bạn chưa rút thiệp' : 'Chưa rút thiệp'}</strong>
          <span className="muted-d">
            {notOpened
              ? 'Về cây thông và bấm Rút thiệp để biết bạn tặng quà cho ai.'
              : 'Khi mọi người đã treo thiệp, quản trò sẽ rút thiệp. Lúc đó bạn mở lại trang này để xem mình tặng quà cho ai.'}
          </span>
        </div>
        {notOpened ? (
          <a className="btn" href="/" style={{ marginTop: 'auto' }}>Về cây thông để rút thiệp</a>
        ) : (
          <a className="btn" href="/thiep" style={{ marginTop: 'auto' }}>Xem thiệp của tôi</a>
        )}
      </main>
    )
  }

  // Theo bản mẫu: "Thiệp bạn tặng" + nickname nằm trong thiệp; nút Đã gói quà ghim ở đáy màn hình.
  return (
    <main className="screen has-dock">
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <a className="back" href="/"><Back /> Cây thông</a>
        <span className="chip-phase">{PHASE_LABEL[game.phase]}</span>
      </header>
      <section className="paper pin" style={{ padding: '28px 20px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <div className="kicker">Thiệp bạn tặng</div>
          <h1 style={{ font: '800 30px/1.1 var(--font-display)' }}>{assignment.nickname}</h1>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="label">3 món quà mong muốn</div>
          {assignment.wishes.map((w, i) => <div className="wish" key={i}>{w}</div>)}
        </div>
        {assignment.note && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="label">Lưu ý cho người tặng</div>
            <div className="wish note">{assignment.note}</div>
          </div>
        )}
        <ul className="gift-notes">
          <li>Bạn chọn mua 1, 2 hay cả 3 món tuỳ theo bạn cân đối trong ngân sách nhé!</li>
          <li>Ngân sách: <strong>{game.budget}</strong></li>
        </ul>
      </section>
      {game.phase === 'drawn' && <div className="info info-tips">
        <div className="gift-tag">
          <div>Gửi:<br />{assignment.nickname}</div>
          <span className="ln" aria-hidden />
          <span className="ln" aria-hidden />
          <span className="ln" aria-hidden />
          <span className="ln" aria-hidden />
        </div>
        <ul className="warn-list">
          <li>Ghi nhãn như mẫu nhé.</li>
          <li>Có thể viết vài dòng chúc Giáng sinh, hay vì sao bạn chọn món quà này.</li>
          <li>Đừng ký tên nhé.</li>
        </ul>
      </div>}
      {game.phase === 'drawn' && <div className="warn" role="note">
        <Alert />
        <span>Bạn tặng ai là bí mật, đừng để ai nhìn thấy trang này nhé.</span>
      </div>}
      <MyCardLink nickname={me.nickname} wishes={me.wishes} note={me.note} />
      {game.phase === 'drawn' && (
        <div className="dock-cta">
          <GiftReady initial={assignment.giftReady} />
        </div>
      )}
    </main>
  )
}
