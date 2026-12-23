'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { TreeCard, TreeView } from '@/lib/views'
import { Schedule, PHASE_LABEL } from './Schedule'
import { Tree } from './Tree'
import { CardSheet } from './CardSheet'
import { GiftPile, StarApex } from './TreeDeco'
import {
  ChaseBar,
  CompactHead,
  DrawPopup,
  OPEN_LABEL,
  Postcard,
  RevealSheet,
  Toast,
  newestLit,
  useDrawFlow,
  useTreeDeco,
} from './Round2'

const POLL_MS = 5000

export function Home({
  initial,
  justHung,
  justWrapped = false,
}: {
  initial: TreeView
  justHung: boolean
  /** Vừa bấm Đã gói quà ở trang Thiệp bạn tặng: hộp quà rơi xuống gốc cây. */
  justWrapped?: boolean
}) {
  const [view, setView] = useState(initial)
  const [open, setOpen] = useState<{ card: TreeCard; own?: boolean; given?: boolean } | null>(null)
  const [flash, setFlash] = useState(justHung)
  const [toast, setToast] = useState<string | null>(null)
  const [pop, setPop] = useState<number | null>(null)
  const [dropGift, setDropGift] = useState(false)
  const busy = useRef(false)

  const flow = useDrawFlow(view.cards)
  busy.current = flow.stage !== 'idle' || flow.pending

  const refresh = useCallback(async () => {
    // Đang chạy đèn hay đang xem thiệp vừa mở thì không cập nhật, để cây không đổi giữa chừng.
    if (busy.current) return null
    try {
      const res = await fetch('/api/cay', { cache: 'no-store' })
      if (res.ok) {
        const v: TreeView = await res.json()
        setView(v)
        return v
      }
    } catch {
      /* mạng chập chờn: thử lại ở lượt sau */
    }
    return null
  }, [])

  // Trang được dựng lại từ máy chủ (ví dụ sau khi rút): chỉ nhận khi không đang chạy đèn hay xem thiệp vừa mở.
  useEffect(() => {
    if (!busy.current) setView(initial)
  }, [initial])

  useEffect(() => {
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), POLL_MS)
    const onVis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', onVis)
    }
  }, [refresh])

  useEffect(() => {
    if (!justHung) return
    window.history.replaceState(null, '', '/')
    const t = setTimeout(() => setFlash(false), 6000)
    return () => clearTimeout(t)
  }, [justHung])

  // Vừa gói quà xong: hộp quà rơi xuống gốc cây kèm thông báo, rồi bỏ dấu khỏi địa chỉ trang.
  useEffect(() => {
    if (!justWrapped) return
    window.history.replaceState(null, '', '/')
    setToast('Quà của bạn đã nằm dưới gốc cây 🎁')
    // Đợi hộp quà được vẽ (màu ngẫu nhiên tạo sau khi trang hiện) rồi mới cho rơi.
    const t1 = setTimeout(() => setDropGift(true), 150)
    const t2 = setTimeout(() => setDropGift(false), 1200)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [justWrapped])

  // Có thêm quà dưới gốc cây (ví dụ người khác vừa gói quà): hộp mới rơi xuống.
  const prevReady = useRef(view.round2?.ready ?? 0)
  useEffect(() => {
    const r = view.round2?.ready ?? 0
    if (r > prevReady.current) {
      setDropGift(true)
      const t = setTimeout(() => setDropGift(false), 900)
      prevReady.current = r
      return () => clearTimeout(t)
    }
    prevReady.current = r
  }, [view.round2?.ready])

  const { game, me, signedIn } = view
  const round2 = game.phase === 'drawn' ? view.round2 : null
  // Sau buổi tặng quà cây vẫn sáng, và sáng hết: mọi đèn, sticker và ngôi sao.
  const finale = game.phase === 'revealed' && view.round2 ? { ...view.round2, drawn: view.round2.total } : null
  const lights = round2 ?? finale
  const deco = useTreeDeco(view.cards, lights, pop)
  const compact = game.phase !== 'join'

  const hrefFor = (c: TreeCard) => {
    if (!signedIn) return '/tham-gia'
    // Thiệp của mình mở giống thiệp người khác; muốn sửa thì bấm nút Thiệp của tôi.
    return null
  }

  const mustDraw = game.phase === 'drawn' && !!me && !me.drawn && flow.stage === 'idle'
  const myCard = view.cards.find((c) => c.mine)
  const givenCard = view.cards.find((c) => c.assigned)

  const [justDrew, setJustDrew] = useState(false)
  const afterReveal = async () => {
    flow.finish()
    busy.current = false
    setJustDrew(true)
    setToast('Cây vừa sáng thêm 1 đèn ngẫu nhiên nhờ bạn.')
    await refresh()
  }
  // Sau khi mình rút và cây đã cập nhật: thiệp vừa sáng thêm nảy nhẹ.
  const litCount = deco?.lit.size ?? 0
  useEffect(() => {
    if (!justDrew || !me?.drawn) return
    setJustDrew(false)
    setPop(newestLit(deco))
    const t = setTimeout(() => setPop(null), 1500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justDrew, me?.drawn, litCount])

  return (
    <main className={`home${compact ? ' r2-home' : ''}${game.phase === 'revealed' ? ' no-dock' : ''}`}>
      {compact ? (
        <CompactHead view={view} />
      ) : (
        <>
          <header className="home-head">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="sub">{game.name}</div>
              <h1 className="h-xl">🎅🏿 Secret Santa</h1>
            </div>
            <div className="meta">
              <span className="chip-phase">{PHASE_LABEL[game.phase]}</span>
              <span>Quà {game.budget}</span>
              {view.adminLink && <a href="/quan-tro">Quản trò</a>}
            </div>
          </header>
          <Schedule phase={game.phase} budget={game.budget} />
        </>
      )}

      {flash && (
        <div className="flash" role="status">
          Đã treo thiệp lên cây. Bạn sửa được tới khi quản trò rút thiệp.
        </div>
      )}
      {game.phase === 'drawn' && game.revealStartedAt && (
        <div className="flash" role="status">
          Buổi tặng quà đã bắt đầu lúc {new Date(game.revealStartedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })}. Cả team đang cùng lật thiệp.
        </div>
      )}
      {me?.cardRemoved && game.phase === 'join' && (
        <div className="warn" role="alert">
          Quản trò đã gỡ thiệp của bạn. Viết lại thiệp nhé, nhớ đừng ghi chi tiết dễ lộ bạn là ai.
        </div>
      )}

      <div className="home-body">
        <section className="home-tree" aria-label="Cây thông">
          <Tree
            cards={view.cards}
            hrefFor={hrefFor}
            onOpen={(c) => flow.stage === 'idle' && setOpen({ card: c })}
            deco={deco}
            chase={flow.chase}
            apex={lights ? <StarApex counts={lights} quiet={!!finale} /> : undefined}
            base={lights ? <GiftPile count={lights.ready} dropLast={dropGift} /> : undefined}
          />
          {round2 ? <p className="r2-cap">Đèn sáng ngẫu nhiên, thiệp được rút bí mật.</p> : <CountLine view={view} />}
        </section>

        <aside className="home-aside">
          {game.phase === 'revealed' && <div className="desk-only"><Postcard view={view} /></div>}
          <Cta view={view} />
          {view.names && (
            <div className="names-panel">
              <h2>{view.names.length} Santa {game.phase === 'revealed' ? 'đã chơi' : 'đang chơi'}</h2>
              <div className="names">
                {view.names.map((n, i) => (
                  <span key={i}>{n}</span>
                ))}
              </div>
              {game.phase === 'revealed' ? (
                <p className="muted-d">Tên xếp theo bảng chữ cái. Tên thật đã hiện dưới từng thiệp{me ? '; chạm vào thiệp để xem Santa của người đó' : ''}.</p>
              ) : me && game.phase === 'join' ? (
                <p className="muted-d">
                  Xem nickname trong <a href="/thiep">thiệp của bạn</a>, nhớ giữ kín nhé.
                </p>
              ) : me && myCard ? (
                <p className="muted-d">
                  Xem nickname trong{' '}
                  <button type="button" className="inline-link" onClick={() => setOpen({ card: myCard, own: true })}>
                    thiệp của bạn
                  </button>
                  , nhớ giữ kín nhé.
                </p>
              ) : null}
            </div>
          )}
          {game.phase === 'revealed' && (givenCard || myCard) && (
            <div className="cta" style={{ gap: 12 }}>
              {givenCard && (
                <button type="button" className="btn-ghost" onClick={() => setOpen({ card: givenCard, given: true })}>Xem lại thiệp bạn đã tặng</button>
              )}
              {myCard && (
                <button type="button" className="btn-ghost" onClick={() => setOpen({ card: myCard, own: true })}>Xem lại thiệp của bạn</button>
              )}
            </div>
          )}
          {view.adminLink && !compact && <a className="admin-link" href="/quan-tro">Trang quản trò</a>}
        </aside>
      </div>

      {open && open.card.wishes && (
        <CardSheet
          title={open.card.nickname}
          kicker={open.own ? 'Thiệp của bạn' : open.given ? 'Thiệp bạn đã tặng' : undefined}
          wishes={open.card.wishes}
          note={open.card.note}
          owner={open.card.realName}
          santa={open.card.santa}
          onClose={() => setOpen(null)}
          footer={open.own && game.phase === 'drawn' ? 'Thiệp đã khoá sau khi rút thiệp, không sửa được nữa.' : sheetFooter(open.card, game.phase)}
        />
      )}

      {mustDraw && (
        <DrawPopup changed={!!me?.assignmentChanged} pending={flow.pending} error={flow.error} onDraw={flow.start} />
      )}
      <ChaseBar stage={flow.stage} nickname={flow.card?.nickname} />
      {flow.stage === 'reveal' && flow.card && <RevealSheet card={flow.card} game={game} onDone={afterReveal} />}
      {toast && <Toast text={toast} onGone={() => setToast(null)} />}
    </main>
  )
}

function sheetFooter(c: TreeCard, phase: TreeView['game']['phase']) {
  if (phase === 'revealed') return c.assigned ? 'Bạn là Santa của thiệp này.' : null
  if (c.assigned) return `Đây là thiệp bạn rút được. Ghi nhãn quà “Gửi: ${c.nickname}”.`
  return 'Chưa ai biết thiệp này của ai. Tên thật chỉ hiện sau buổi tặng quà.'
}

function CountLine({ view }: { view: TreeView }) {
  const { count, game, signedIn, me } = view
  let text: string
  if (!signedIn) text = count > 0 ? 'thiệp đã treo · đăng nhập để đọc' : 'thiệp đã treo'
  else if (game.phase === 'revealed') text = me ? 'thiệp · chạm để xem Santa' : 'thiệp · đã hiện tên'
  else if (me?.hung) text = 'thiệp đã treo, trong đó có thiệp của bạn'
  else text = count > 0 ? 'thiệp đã treo · chạm để đọc' : 'thiệp đã treo'
  return (
    <div className="count" aria-live="polite">
      <b>{count}</b>
      <span>{text}</span>
    </div>
  )
}

function Cta({ view }: { view: TreeView }) {
  const { game, me, signedIn } = view
  if (!signedIn) {
    return game.phase === 'join' ? (
      <div className="cta">
        <a className="btn" href="/tham-gia">Đăng nhập Google để tham gia</a>
        <div className="hint">Đã tham gia rồi? Đăng nhập lại là vào đúng thiệp.</div>
      </div>
    ) : (
      <>
        <div className="cta dock-cta">
          <a className="btn" href="/tham-gia">{game.phase === 'drawn' ? 'Đăng nhập Google để rút thiệp' : 'Đăng nhập Google'}</a>
        </div>
        <div className="cta">
          <div className="hint">Chỉ người đã tham gia ở Vòng 1 mới có thiệp để rút.</div>
        </div>
      </>
    )
  }
  if (!me) {
    return game.phase === 'join' ? (
      <div className="cta">
        <a className="btn" href="/tham-gia">Tham gia</a>
        <div className="hint">Nhập tên, nhận nickname rồi viết thiệp ngay.</div>
      </div>
    ) : (
      <div className="info">
        <strong>Cuộc chơi đã rút thiệp</strong>
        <span className="muted-d">Tài khoản này chưa tham gia nên không có thiệp để tặng. Nếu bạn đã tham gia bằng tài khoản Google khác, hãy đổi tài khoản.</span>
        <form action="/auth/dang-xuat?sau=/tham-gia" method="post">
          <button className="linkbtn" style={{ color: 'var(--star)' }}>Đổi tài khoản</button>
        </form>
      </div>
    )
  }
  // Sau khi hiện tên: hai nút xem lại thiệp nằm ở cuối trang, không ghim ở đáy màn hình.
  if (game.phase === 'revealed') return null
  if (game.phase === 'join') {
    // Nút chính ghim ở đáy màn hình điện thoại; dòng xem nickname nằm trong khung Santa đang chơi.
    return (
      <div className="cta dock-cta">
        <a className="btn" href="/thiep">{me.hung ? 'Sửa thiệp của tôi' : 'Viết thiệp'}</a>
      </div>
    )
  }
  return (
    <div className="cta dock-cta">
      <a className="btn" href="/la-tham">{OPEN_LABEL}</a>
    </div>
  )
}
