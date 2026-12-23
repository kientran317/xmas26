'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { AdminCard, AdminView } from '@/lib/views'
import {
  addDecoysAction,
  drawAction,
  redrawAction,
  removeDecoysAction,
  removePlayerAtSlotAction,
  resetRevealAction,
  revealAction,
  settingsAction,
  type ActionState,
} from '@/app/actions'
import { Check } from './icons'

export function AdminBoard({ board, blocker }: { board: AdminView; blocker: string | null }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [toast, setToast] = useState<ActionState>()
  const { game, people, cards } = board
  const phase = game.phase

  // Tải lại định kỳ để thấy người mới tham gia và tình trạng rút thiệp, gói quà.
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === 'visible' && router.refresh(), 8000)
    return () => clearInterval(id)
  }, [router])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 5000)
    return () => clearTimeout(t)
  }, [toast])

  const act = (confirmText: string | null, fn: () => Promise<ActionState>) => {
    if (confirmText && !window.confirm(confirmText)) return
    start(async () => {
      const r = await fn()
      setToast(r)
      router.refresh()
    })
  }

  const missing = Math.max(0, board.joined - board.hung)
  const revealStarted = !!game.revealStartedAt
  const appUrl = typeof window !== 'undefined' ? window.location.origin : ''

  return (
    <div className="admin">
      <header className="admin-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="sub">{game.name}</div>
          <h1>Bảng quản trò</h1>
        </div>
        <div className="links">
          <span style={{ color: 'var(--sage-100)' }}>Quản trò</span>
          <a className="star" href="/">Về cây thông</a>
          <form action="/auth/dang-xuat?sau=/quan-tro" method="post">
            <button className="linkbtn" style={{ fontSize: 14 }}>Đăng xuất</button>
          </form>
        </div>
      </header>

      <main className="admin-main">
        <section aria-label="Điều khiển cuộc chơi" className="phase-cards">
          <div className="pcard">
            <div className="label">Giai đoạn 1 · Tham gia và gửi thiệp</div>
            <div className="big">{board.hung} thiệp đã treo</div>
            <div className="txt" style={{ marginTop: 'auto' }}>
              {board.joined} người đã tham gia
              {board.joined === 0 ? '.' : missing === 0 ? ', ai cũng đã treo thiệp.' : `, còn ${missing} người chưa treo thiệp.`}{' '}
              Ai có link cũng vào được, nên soát tên trước khi rút thiệp.
            </div>
            {phase === 'join' && <CopyLink url={appUrl} />}
          </div>

          <div className="pcard">
            <div className="label">Giai đoạn 2 · Rút thiệp</div>
            {phase === 'join' ? (
              <>
                <div className="txt">
                  Rút thiệp khi mọi người đã treo thiệp (tối thiểu 3 người). Sau khi rút, thiệp khoá và mỗi người nhận một thiệp để tặng.
                </div>
                <button
                  className="btn-md"
                  style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
                  disabled={!!blocker || pending}
                  onClick={() =>
                    act(`Rút thiệp cho ${board.joined} người? Sau khi rút, thiệp sẽ khoá và mỗi người tự vào app mở thiệp của mình.${board.decoys ? ` ${board.decoys} thiệp mẫu sẽ được gỡ khỏi cây.` : ''}`, drawAction)
                  }
                >
                  {blocker ?? 'Rút thiệp'}
                </button>
              </>
            ) : (
              <>
                <div className="mid"><Check size={24} color="#1F6A52" /> Đã rút thiệp</div>
                <div className="txt">
                  Thiệp đã khoá. {board.drawn}/{board.joined} người đã mở thiệp, {board.ready}/{board.joined} đã gói quà.
                </div>
                {phase === 'drawn' && !revealStarted && (
                  <button
                    className="btn-small"
                    style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                    disabled={pending}
                    onClick={() =>
                      act(
                        'Rút lại từ đầu? Kết quả rút thiệp sẽ bị huỷ và cuộc chơi quay về giai đoạn 1. Chỉ nên làm khi chưa ai mua quà.',
                        redrawAction,
                      )
                    }
                  >
                    Rút lại từ đầu
                  </button>
                )}
              </>
            )}
          </div>

          <div className="pcard dark">
            <div className="label">Giai đoạn 3 · Tặng quà</div>
            <div className="txt">
              {phase === 'revealed'
                ? 'Đã hiện tên cho cả team. Trên app, mọi người xem được ai đứng sau nickname nào và ai tặng ai.'
                : revealStarted
                  ? `Đã bắt đầu tặng quà lúc ${timeVN(game.revealStartedAt!)}. App của mọi người đều hiện mốc này.`
                  : 'Mở màn tặng quà trước, rồi mới share màn hình. Cả team cùng đoán nickname và Santa của từng người. Khi bạn lật thiệp đầu tiên, app của mọi người sẽ báo đã bắt đầu; sau đó không rút lại hay gỡ người được nữa.'}
            </div>
            {phase === 'drawn' && !revealStarted && (board.drawn < board.joined || board.ready < board.joined) && (
              <div className="warn" role="note">
                {[
                  board.drawn < board.joined && `${board.joined - board.drawn} người chưa rút thiệp`,
                  board.ready < board.joined && `${board.joined - board.ready} người chưa gói quà`,
                ].filter(Boolean).join(', ')}. Xem tên ở danh sách bên dưới và nhắc họ trước khi bắt đầu nhé.
              </div>
            )}
            <div className="row">
              {phase === 'join' ? (
                <button className="btn-md" disabled>Bắt đầu tặng quà</button>
              ) : (
                <a className="btn-md" href="/quan-tro/cong-bo">{phase === 'revealed' ? 'Xem lại ai tặng ai' : revealStarted ? 'Tiếp tục lật thiệp' : 'Mở màn tặng quà'}</a>
              )}
              {phase === 'drawn' && revealStarted && (
                <button
                  className="btn-md ghost"
                  disabled={pending}
                  onClick={() =>
                    act(
                      'Đặt lại màn tặng quà từ đầu? Mọi thiệp đã lật sẽ úp lại và app của mọi người không còn báo đã bắt đầu. Kết quả rút thiệp và ai đã gói quà vẫn giữ nguyên.',
                      resetRevealAction,
                    )
                  }
                >
                  Đặt lại từ đầu
                </button>
              )}
            </div>
            {phase === 'drawn' && (
              <details className="txt">
                <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>Không chiếu màn hình được?</summary>
                <p style={{ marginBottom: 10 }}>Hiện tên từ xa để cả team tự xem trên điện thoại. Cách này bỏ qua phần lật từng thiệp.</p>
                <button
                  className="btn-md ghost"
                  disabled={pending}
                  onClick={() =>
                    act(
                      'Hiện tên cho cả team? App của mọi người sẽ thấy ai đứng sau nickname nào và ai tặng ai. Không hoàn tác được.',
                      revealAction,
                    )
                  }
                >
                  Hiện tên cho cả team
                </button>
              </details>
            )}
          </div>
        </section>

        <Settings name={game.name} budget={game.budget} disabled={phase === 'revealed'} />

        <div className="admin-lists">
          <section aria-label="Người đã tham gia" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
              <h2 className="sec">{board.joined} người đã tham gia</h2>
              {phase !== 'join' && <div className="muted">{board.drawn}/{board.joined} đã mở thiệp · {board.ready}/{board.joined} đã gói quà</div>}
            </div>
            <div className="muted">
              Xếp theo tên, không kèm nickname. Chính quản trò cũng không biết nickname nào của ai, cho tới buổi tặng quà.
            </div>
            {people.length === 0 ? (
              <div className="pcard"><div className="txt">Chưa ai tham gia. Dán link app vào group chat để mọi người vào.</div></div>
            ) : (
              <ul className="people-list">
                {people.map((p, i) => (
                  <li key={i}>
                    <span className="nm">
                      {p.realName}
                      {p.isAdmin && <span className="badge-admin">Quản trò</span>}
                    </span>
                    {phase !== 'join' &&
                      (p.giftReady ? <span className="pill-ok">Đã gói quà</span> : p.drawn ? <span className="pill-mid">Đã rút thiệp</span> : <span className="pill-no">Chưa rút thiệp</span>)}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Nickname và thiệp" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="sec">{board.hung} thiệp trên cây</h2>
            <div className="muted">
              {missing > 0 ? `Còn ${missing} người chưa treo thiệp. ` : ''}Chỉ có nickname, như mọi người thấy trên cây. Gỡ khi thiệp phản cảm, tự làm lộ người viết, hoặc người đó không chơi nữa.
            </div>
            {phase === 'join' && (
              <div className="pcard" style={{ gap: 10 }}>
                <div className="txt">
                  {board.decoys > 0
                    ? `Đang có ${board.decoys} thiệp mẫu trên cây, lẫn với thiệp thật để người đầu tiên đỡ ngại. Chúng tự biến mất khi bạn bấm Rút thiệp, không bao giờ vào vòng tặng quà.`
                    : 'Treo vài thiệp mẫu để cây không trống và người đầu tiên đỡ ngại. Thiệp mẫu tự biến mất khi bạn bấm Rút thiệp.'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {board.decoys === 0 && (
                    <button className="btn-small" disabled={pending} onClick={() => act(null, addDecoysAction)}>
                      Treo 3 thiệp mẫu
                    </button>
                  )}
                  {board.decoys > 0 && (
                    <button
                      className="btn-small"
                      disabled={pending}
                      onClick={() => act('Gỡ hết thiệp mẫu khỏi cây ngay bây giờ?', removeDecoysAction)}
                    >
                      Gỡ thiệp mẫu ngay
                    </button>
                  )}
                </div>
              </div>
            )}
            {cards.length > 0 && (
              <div className="tbl-wrap">
                <table className="tbl tbl-cards">
                  <thead>
                    <tr>
                      <th scope="col">Nickname</th>
                      <th scope="col">3 món quà mong muốn</th>
                      <th scope="col">Lưu ý cho người tặng</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cards.map((c) => (
                      <tr key={c.slot}>
                        <th scope="row">
                          <div className="nick">{c.nickname}</div>
                          {c.decoy && <span className="badge-admin">Thiệp mẫu</span>}
                        </th>
                        {c.hung ? (
                          <>
                            <td>
                              <ol className="wish-cell">
                                {c.wishes.map((w, i) => <li key={i}>{w}</li>)}
                              </ol>
                            </td>
                            <td>{c.note || <span className="muted">Không có</span>}</td>
                          </>
                        ) : (
                          <td colSpan={2}><span className="pill-no">Chưa treo thiệp</span></td>
                        )}
                        <td>
                          <button
                            className="btn-small"
                            disabled={pending || phase === 'revealed' || revealStarted}
                            onClick={() => act(removeConfirm(c, phase), () => removePlayerAtSlotAction(c.slot))}
                          >
                            Gỡ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>

      {toast && (toast.error || toast.ok) && (
        <div className={`toast ${toast.error ? 'bad' : 'ok'}`} role="status">{toast.error ?? toast.ok}</div>
      )}
    </div>
  )
}

function removeConfirm(c: AdminCard, phase: AdminView['game']['phase']) {
  if (c.decoy) return `Gỡ thiệp mẫu ${c.nickname}?`
  if (phase === 'join')
    return `Gỡ người giữ nickname ${c.nickname} cùng thiệp của họ khỏi cuộc chơi? Nếu muốn, họ vẫn tham gia lại được bằng link và sẽ nhận nickname mới.`
  return `Gỡ người giữ nickname ${c.nickname}? Người đang tặng cho ${c.nickname} sẽ chuyển sang tặng thiệp mà người này đang giữ. Không hoàn tác được.`
}

function Settings({ name, budget, disabled }: { name: string; budget: string; disabled: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(settingsAction, undefined)
  return (
    <section aria-label="Thiết lập" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="sec">Thiết lập</h2>
      <form action={action} className="settings">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="ten">Tên cuộc chơi</label>
          <input id="ten" name="name" className="in" defaultValue={name} maxLength={60} required disabled={disabled} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="ngansach">Ngân sách</label>
          <input id="ngansach" name="budget" className="in" defaultValue={budget} maxLength={40} required disabled={disabled} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn-paper" style={{ minHeight: 48 }} disabled={pending || disabled}>Lưu thiết lập</button>
          {state?.ok && <span className="muted">{state.ok}</span>}
        </div>
      </form>
      {state?.error && <div className="err" role="alert">{state.error}</div>}
    </section>
  )
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className="btn-small"
      style={{ alignSelf: 'flex-start' }}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url || window.location.origin)
          setCopied(true)
          setTimeout(() => setCopied(false), 2500)
        } catch {
          window.prompt('Sao chép link này để gửi vào group chat:', url || window.location.origin)
        }
      }}
    >
      {copied ? 'Đã sao chép link' : 'Sao chép link app'}
    </button>
  )
}

function timeVN(isoTime: string) {
  return new Date(isoTime).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
}
