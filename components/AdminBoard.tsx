'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { AdminCard, AdminView } from '@/lib/views'
import {
  addDecoysAction,
  drawAction,
  redrawAction,
  removeCardAction,
  removeDecoysAction,
  removePlayerAction,
  revealAction,
  settingsAction,
  type ActionState,
} from '@/app/actions'
import { CardSheet } from './CardSheet'
import { Check } from './icons'

export function AdminBoard({ board, blocker }: { board: AdminView; blocker: string | null }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [toast, setToast] = useState<ActionState>()
  const [open, setOpen] = useState<AdminCard | null>(null)
  const { game, people, cards } = board
  const phase = game.phase

  // Tải lại định kỳ để thấy người mới tham gia và tình trạng chuẩn bị quà.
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
              Ai có link cũng vào được, nên soát tên trước khi rút thăm.
            </div>
            {phase === 'join' && <CopyLink url={appUrl} />}
          </div>

          <div className="pcard">
            <div className="label">Giai đoạn 2 · Rút thăm</div>
            {phase === 'join' ? (
              <>
                <div className="txt">
                  Rút thăm khi mọi người đã treo thiệp (tối thiểu 3 người). Sau khi rút, thiệp khoá và mỗi người nhận một lá thăm.
                </div>
                <button
                  className="btn-md"
                  style={{ marginTop: 'auto', alignSelf: 'flex-start' }}
                  disabled={!!blocker || pending}
                  onClick={() =>
                    act(`Rút thăm cho ${board.joined} người? Sau khi rút, thiệp sẽ khoá.${board.decoys ? ` ${board.decoys} thiệp mẫu sẽ được gỡ khỏi cây.` : ''}`, drawAction)
                  }
                >
                  {blocker ?? 'Rút thăm'}
                </button>
              </>
            ) : (
              <>
                <div className="mid"><Check size={24} color="#1F6A52" /> Đã rút thăm</div>
                <div className="txt">
                  Thiệp đã khoá. Mỗi người đang giữ một lá thăm. {board.ready}/{board.joined} người đã chuẩn bị quà.
                </div>
                {phase === 'drawn' && !revealStarted && (
                  <button
                    className="btn-small"
                    style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
                    disabled={pending}
                    onClick={() =>
                      act(
                        'Rút lại từ đầu? Mọi lá thăm sẽ bị huỷ và cuộc chơi quay về giai đoạn 1. Chỉ nên làm khi chưa ai mua quà.',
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
            <div className="label">Giai đoạn 3 · Công bố</div>
            <div className="txt">
              {phase === 'revealed'
                ? 'Đã công bố cho cả team. App của mọi người đang hiện ai đứng sau nickname nào.'
                : revealStarted
                  ? `Đã mở màn công bố lúc ${timeVN(game.revealStartedAt!)}. App của mọi người đều hiện mốc này.`
                  : 'Lật từng thiệp trên màn hình chung, rồi mở kết quả cho cả team. Chỉ mở khi cả team đã tập trung: app của mọi người sẽ hiện lúc bạn mở.'}
            </div>
            <div className="row">
              {phase === 'join' ? (
                <button className="btn-md" disabled>Mở màn công bố</button>
              ) : (
                <a className="btn-md" href="/quan-tro/cong-bo">Mở màn công bố</a>
              )}
              {phase !== 'revealed' && (
                <button
                  className="btn-md ghost"
                  disabled={phase !== 'drawn' || pending}
                  onClick={() =>
                    act(
                      'Công bố cho cả team? Mọi người sẽ thấy ai đứng sau nickname nào. Không hoàn tác được.',
                      revealAction,
                    )
                  }
                >
                  Công bố cho cả team
                </button>
              )}
            </div>
          </div>
        </section>

        <Settings name={game.name} budget={game.budget} disabled={phase === 'revealed'} />

        <div className="admin-lists">
          <section aria-label="Người chơi" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
              <h2 className="sec">{board.joined} người đã tham gia</h2>
              {phase !== 'join' && <div className="muted">{board.ready}/{board.joined} người đã chuẩn bị quà.</div>}
            </div>
            <div className="muted">
              Danh sách này không kèm nickname. Chính quản trò cũng không biết nickname nào của ai, cho tới buổi công bố.
            </div>
            {people.length === 0 ? (
              <div className="pcard"><div className="txt">Chưa ai tham gia. Dán link app vào group chat để mọi người vào.</div></div>
            ) : (
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">Tên thật</th>
                      {phase !== 'join' && <th scope="col" style={{ width: '30%' }}>Quà</th>}
                      <th scope="col" style={{ width: '20%' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((p) => (
                      <tr key={p.id}>
                        <th scope="row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                            {p.realName}
                            {p.isAdmin && <span className="badge-admin">Quản trò</span>}
                          </div>
                        </th>
                        {phase !== 'join' && (
                          <td>
                            {p.giftReady ? <span className="pill-ok">Đã chuẩn bị</span> : <span className="pill-no">Chưa xong</span>}
                          </td>
                        )}
                        <td>
                          <button
                            className="btn-small"
                            disabled={pending || phase === 'revealed'}
                            onClick={() =>
                              act(
                                phase === 'join'
                                  ? `Gỡ ${p.realName} cùng thiệp của họ khỏi cuộc chơi?`
                                  : `Gỡ ${p.realName}? Người đang tặng cho ${p.realName} sẽ chuyển sang tặng thiệp mà ${p.realName} đang giữ.`,
                                () => removePlayerAction(p.id),
                              )
                            }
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

          <section aria-label="Thiệp trên cây" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="sec">{board.hung} thiệp trên cây</h2>
            <div className="muted">
              {missing > 0 ? `Còn ${missing} người chưa treo thiệp. ` : ''}Thiệp chỉ có nickname, như mọi người thấy trên cây.
            </div>
            {phase === 'join' && (
              <div className="pcard" style={{ gap: 10 }}>
                <div className="txt">
                  {board.decoys > 0
                    ? `Đang có ${board.decoys} thiệp mẫu trên cây, lẫn với thiệp thật để người đầu tiên đỡ ngại. Chúng tự biến mất khi bạn bấm Rút thăm, không bao giờ vào vòng tặng quà.`
                    : 'Treo vài thiệp mẫu để cây không trống và người đầu tiên đỡ ngại. Thiệp mẫu tự biến mất khi bạn bấm Rút thăm.'}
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
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">Nickname</th>
                      <th scope="col" style={{ width: '30%' }}>Thiệp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cards.map((c) => (
                      <tr key={c.slot}>
                        <th scope="row"><div className="nick">{c.nickname}</div></th>
                        <td>
                          <button className="linkbtn" style={{ fontSize: 14, fontWeight: 400 }} onClick={() => setOpen(c)}>
                            Xem thiệp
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

      {open && (
        <CardSheet
          title={open.nickname}
          wishes={open.wishes}
          note={open.note}
          onClose={() => setOpen(null)}
          actions={
            phase === 'join' ? (
              <button
                className="btn-paper"
                disabled={pending}
                onClick={() => {
                  const slot = open.slot
                  setOpen(null)
                  act(
                    `Gỡ thiệp của ${open.nickname}? Người viết sẽ thấy lời nhắn viết lại.`,
                    () => removeCardAction(slot),
                  )
                }}
              >
                Gỡ thiệp
              </button>
            ) : null
          }
          footer={
            phase === 'join'
              ? 'Gỡ thiệp khi thiệp phản cảm hoặc tự làm lộ người viết.'
              : 'Thiệp đã khoá sau khi rút thăm.'
          }
        />
      )}

      {toast && (toast.error || toast.ok) && (
        <div className={`toast ${toast.error ? 'bad' : 'ok'}`} role="status">{toast.error ?? toast.ok}</div>
      )}
    </div>
  )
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
