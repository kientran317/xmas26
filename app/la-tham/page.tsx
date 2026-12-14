import { redirect } from 'next/navigation'
import { getMe } from '@/lib/data'
import { Alert, Back } from '@/components/icons'
import { GiftReady } from '@/components/GiftReady'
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
    return (
      <main className="screen">
        {head}
        <div className="info">
          <strong>Chưa rút thiệp</strong>
          <span className="muted-d">Khi mọi người đã treo thiệp, quản trò sẽ rút thiệp. Lúc đó bạn mở lại trang này để xem mình tặng quà cho ai.</span>
        </div>
        <a className="btn" href="/thiep" style={{ marginTop: 'auto' }}>Xem thiệp của tôi</a>
      </main>
    )
  }

  return (
    <main className="screen">
      {head}
      <p className="muted-d" style={{ fontSize: 14, marginTop: -6 }}>Bạn chuẩn bị quà cho chủ của tấm thiệp này.</p>
      <section className="paper pin" style={{ padding: '28px 20px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ font: '800 30px/1.1 var(--font-display)' }}>{assignment.nickname}</h2>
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
      <div className="info info-tips">
        <div className="gift-tag">
          <div>Gửi:<br />{assignment.nickname}</div>
          <span className="ln" aria-hidden />
          <span className="ln" aria-hidden />
          <span className="ln" aria-hidden />
          <div className="sign" aria-hidden>Ký tên (tuỳ bạn)</div>
        </div>
        <ul className="warn-list">
          <li>Ghi nhãn quà đúng như mẫu bên cạnh.</li>
          <li>Bạn có thể viết vài dòng kèm quà: một lời chúc Giáng sinh, hay vì sao bạn chọn món quà này cho người nhận.</li>
          <li>Bạn có thể ký tên mình hoặc không, nhưng lưu ý bạn tặng ai là bí mật, đừng để lộ nhé.</li>
        </ul>
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="warn" role="note">
          <Alert />
          <span>Bạn tặng ai là bí mật, đừng để ai nhìn thấy trang này nhé.</span>
        </div>
        <GiftReady initial={assignment.giftReady} />
      </div>
    </main>
  )
}
