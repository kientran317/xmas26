'use client'

import { useCallback, useEffect, useState } from 'react'
import type { TreeCard, TreeView } from '@/lib/views'
import { GiftReady } from './GiftReady'
import { Schedule, PHASE_LABEL } from './Schedule'
import { Tree } from './Tree'
import { CardSheet } from './CardSheet'

const POLL_MS = 5000

export function Home({ initial, justHung }: { initial: TreeView; justHung: boolean }) {
  const [view, setView] = useState(initial)
  const [open, setOpen] = useState<TreeCard | null>(null)
  const [flash, setFlash] = useState(justHung)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/cay', { cache: 'no-store' })
      if (res.ok) setView(await res.json())
    } catch {
      /* mạng chập chờn: thử lại ở lượt sau */
    }
  }, [])

  useEffect(() => setView(initial), [initial])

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

  const { game, me, signedIn } = view
  const assigned = view.cards.find((c) => c.assigned)

  const hrefFor = (c: TreeCard) => {
    if (!signedIn) return '/tham-gia'
    if (c.mine && game.phase === 'join') return '/thiep'
    return null
  }

  return (
    <main className="home">
      <header className="home-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="sub">{game.name}</div>
          <h1 className="h-xl">Cây thông đổi quà</h1>
        </div>
        <div className="meta">
          <span className="chip-phase">{PHASE_LABEL[game.phase]}</span>
          <span>Quà {game.budget}</span>
          {view.adminLink && <a href="/quan-tro">Quản trò</a>}
        </div>
      </header>
      <Schedule phase={game.phase} budget={game.budget} />

      {flash && (
        <div className="flash" role="status">
          Đã treo thiệp lên cây. Bạn sửa được tới khi quản trò rút thăm.
        </div>
      )}
      {game.phase === 'drawn' && game.revealStartedAt && (
        <div className="flash" role="status">
          Quản trò đã mở màn công bố lúc {new Date(game.revealStartedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })}. Buổi công bố đang diễn ra.
        </div>
      )}
      {me?.cardRemoved && game.phase === 'join' && (
        <div className="warn" role="alert">
          Quản trò đã gỡ thiệp của bạn. Viết lại thiệp nhé, nhớ đừng ghi chi tiết dễ lộ bạn là ai.
        </div>
      )}

      <div className="home-body">
        <section className="home-tree" aria-label="Cây thông">
          <Tree cards={view.cards} hrefFor={hrefFor} onOpen={setOpen} />
          <CountLine view={view} />
          {signedIn && game.phase !== 'join' && view.cards.length > 0 && <Legend view={view} />}
        </section>

        <aside className="home-aside">
          <Cta view={view} />
          {assigned && game.phase !== 'join' && (
            <AssignedCard card={assigned} giftReady={!!me?.giftReady} />
          )}
          {view.names && (
            <div className="names-panel">
              <h2>{view.names.length} người đã tham gia</h2>
              <div className="names">
                {view.names.map((n, i) => (
                  <span key={i}>{n}</span>
                ))}
              </div>
              <p className="muted-d">
                {game.phase === 'revealed'
                  ? 'Tên xếp theo bảng chữ cái. Tên thật đã hiện dưới từng thiệp trên cây.'
                  : 'Tên xếp theo bảng chữ cái. Nickname nào của ai vẫn được giữ kín tới buổi công bố.'}
              </p>
            </div>
          )}
          {view.adminLink && <a className="admin-link" href="/quan-tro">Trang quản trò</a>}
        </aside>
      </div>

      {open && open.wishes && (
        <CardSheet
          title={open.nickname}
          wishes={open.wishes}
          note={open.note}
          owner={open.realName}
          onClose={() => setOpen(null)}
          footer={sheetFooter(open, game.phase)}
        />
      )}
    </main>
  )
}

function sheetFooter(c: TreeCard, phase: TreeView['game']['phase']) {
  if (c.mine) return 'Đây là thiệp của bạn.'
  if (c.assigned) return `Đây là thiệp bạn rút được. Ghi nhãn quà “Gửi: ${c.nickname}”.`
  if (phase === 'revealed') return 'Cả team đã biết ai đứng sau nickname này.'
  return 'Chưa ai biết thiệp này của ai. Tên thật chỉ hiện sau buổi công bố.'
}

function CountLine({ view }: { view: TreeView }) {
  const { count, game, signedIn, me } = view
  let text: string
  if (!signedIn) text = count > 0 ? 'thiệp đã treo · đăng nhập để đọc' : 'thiệp đã treo'
  else if (game.phase === 'drawn') text = 'thiệp, đã khoá'
  else if (game.phase === 'revealed') text = 'thiệp · đã công bố'
  else if (me?.hung) text = 'thiệp đã treo, trong đó có thiệp của bạn'
  else text = count > 0 ? 'thiệp đã treo · chạm để đọc' : 'thiệp đã treo'
  return (
    <div className="count" aria-live="polite">
      <b>{count}</b>
      <span>{text}</span>
    </div>
  )
}

function Legend({ view }: { view: TreeView }) {
  return (
    <div className="legend">
      {view.me?.hung && (
        <span><i className="mine" aria-hidden />Thiệp của bạn</span>
      )}
      {view.cards.some((c) => c.assigned) && (
        <span><i className="assigned" aria-hidden />Thiệp bạn rút được</span>
      )}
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
      <div className="cta">
        <a className="btn" href="/tham-gia">Đăng nhập Google</a>
        <div className="hint">Người đã tham gia đăng nhập để xem lá thăm của mình.</div>
      </div>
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
        <strong>Cuộc chơi đã rút thăm</strong>
        <span className="muted-d">Tài khoản này chưa tham gia nên không có lá thăm. Nếu bạn đã tham gia bằng tài khoản Google khác, hãy đổi tài khoản.</span>
        <form action="/auth/dang-xuat?sau=/tham-gia" method="post">
          <button className="linkbtn" style={{ color: 'var(--star)' }}>Đổi tài khoản</button>
        </form>
      </div>
    )
  }
  if (game.phase === 'join') {
    return (
      <div className="cta">
        <a className="btn" href="/thiep">{me.hung ? 'Thiệp của tôi' : 'Viết thiệp'}</a>
        <div className="hint">
          <span>
            Xem nickname trong <a href="/thiep" style={{ color: 'var(--star)' }}>thiệp của bạn</a>, nhớ giữ kín nhé.
          </span>
        </div>
      </div>
    )
  }
  return (
    <div className={`cta${game.phase === 'drawn' ? ' mob-only' : ''}`}>
      <a className={game.phase === 'drawn' ? 'btn' : 'btn-ghost'} href="/la-tham">
        {game.phase === 'drawn' ? 'Mở lá thăm' : 'Lá thăm của tôi'}
      </a>
      <div className="hint">
        <span>
          Xem nickname trong <a href="/thiep" style={{ color: 'var(--star)' }}>thiệp của bạn</a>, nhớ giữ kín nhé.
        </span>
      </div>
    </div>
  )
}

function AssignedCard({ card, giftReady }: { card: TreeCard; giftReady: boolean }) {
  return (
    <div className="paper desk-only" style={{ padding: 24, flexDirection: 'column', gap: 14 }}>
      <div className="label">Lá thăm của bạn, giữ bí mật nhé</div>
      <h2 style={{ font: '800 32px/1.1 var(--font-display)' }}>{card.nickname}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="label">3 món quà mong muốn</div>
        {card.wishes?.map((w, i) => <div className="wish" key={i}>{w}</div>)}
      </div>
      {card.note ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="label">Lưu ý cho người tặng</div>
          <div className="wish note">{card.note}</div>
        </div>
      ) : null}
      <div className="muted" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
        Ghi nhãn quà “Gửi: {card.nickname}”. Không ghi tên bạn lên quà.
      </div>
      <div className="muted">
        <strong style={{ color: 'var(--ink)' }}>Viết thêm vài dòng kèm quà:</strong> một lời chúc Giáng sinh, hay một điều vui về món quà. Nhớ không ký tên.
      </div>
      <GiftReady key={String(giftReady)} initial={giftReady} />
    </div>
  )
}
