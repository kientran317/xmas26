import { redirect } from 'next/navigation'
import { getMe } from '@/lib/data'
import { Back } from '@/components/icons'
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
          <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
            Bạn chỉ cần chọn 1 trong 3 món. Ngân sách còn dư thì mua thêm món khác cũng được, tuỳ bạn.
          </div>
        </div>
        {assignment.note && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="label">Lưu ý cho người tặng</div>
            <div className="wish note">{assignment.note}</div>
          </div>
        )}
        <div className="facts">
          <span>Ngân sách<br /><strong>{game.budget}</strong></span>
          <span>Chia quà<br /><strong>Quản trò báo trong group</strong></span>
        </div>
      </section>
      <div className="info" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: '14px 16px' }}>
        <div className="gift-label">Gửi:<br />{assignment.nickname}</div>
        <div className="muted-d">Ghi nhãn quà đúng như thế này. Không ghi tên bạn lên quà.</div>
      </div>
      <div className="info">
        <strong>Viết thêm vài dòng kèm quà</strong>
        <div className="muted-d">Một lời chúc Giáng sinh, hay một điều vui về món quà: vì sao bạn chọn nó, bạn mong người nhận dùng nó thế nào. Nhớ không ký tên.</div>
        <div className="tip-sample">“Giáng sinh an lành nha! Mong món quà nhỏ này làm bạn cười mỗi lần nhìn thấy.”</div>
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <GiftReady initial={assignment.giftReady} />
        <div className="muted-d" style={{ textAlign: 'center' }}>Bạn tặng ai là bí mật, đừng để ai nhìn thấy trang này nhé.</div>
      </div>
    </main>
  )
}
