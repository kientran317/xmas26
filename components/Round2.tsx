'use client'

// Vòng 2 trên trang chủ: thanh lịch trình gọn, popup rút thiệp, màn đèn chạy, thiệp mở ra.
// Thiết kế: docs/superpowers/specs/2026-12-15-vong-2-thap-sang-cay-thong-design.md

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { drawMyCardAction } from '@/app/actions'
import type { DrawnCard } from '@/lib/game'
import type { PubGame, Round2Counts, TreeCard, TreeView } from '@/lib/views'
import { STEPS } from './Schedule'
import type { TreeChase, TreeDeco } from './Tree'
import { shuffleLocal } from './treeUtils'

/** 17 sticker khác nhau: mỗi thiệp một cái, xáo lại mỗi lần mở trang. */
const STICKERS = ['⭐', '🔔', '🍬', '❄️', '🎀', '🧦', '🍪', '🦌', '🎶', '🍭', '⛄', '🕯️', '🧸', '🌟', '🎈', '🫖', '🧁']
const BULBS = ['#FFD45E', '#FF8F80', '#8FE3B0', '#9AD0FF', '#FFB3E6']

export const OPEN_LABEL = '💌 Xem thiệp và gói quà'

// ---------- Đầu trang gọn ----------

export function CompactHead({ view }: { view: TreeView }) {
  const { game, me, round2 } = view
  const steps = STEPS(game.budget)
  const cur = 1
  let line = ''
  let nudge = false
  if (game.phase === 'drawn' && round2) {
    const left = round2.total - round2.drawn
    if (me && !me.drawn) line = 'Rút thiệp để biết bạn tặng ai'
    else {
      nudge = true
      line =
        left <= 0
          ? 'Sao đã sáng: cả team rút xong!'
          : left === 1
            ? 'Còn 1 người nữa là sao sáng hết!'
            : `Còn ${left} người nữa là sao sáng hết`
    }
  }
  return (
    <header className="c-head">
      <div className="c-title">
        <h1>🎅🏿 Secret Santa</h1>
        <span>{game.name}</span>
        {view.adminLink && <a href="/quan-tro" className="c-admin">Quản trò</a>}
      </div>
      {game.phase === 'revealed' ? (
        <div className="mob-only"><Postcard view={view} /></div>
      ) : (
        <div
          className="rail"
          aria-label="Lịch trình"
          style={{ gridTemplateColumns: steps.map((_, i) => (i === cur ? 'minmax(0, 1fr)' : 'auto')).join(' ') }}
        >
          {steps.map((s, i) => {
            const st = i < cur ? 'Đã xong' : i === cur ? 'Đang diễn ra' : 'Tiếp theo'
            const cls = i < cur ? 'done' : i === cur ? 'now' : ''
            return (
              <span key={i} className={`rail-step ${cls}`}>
                <span className="st">{st}</span>
                {i === cur ? (
                  <>
                    <span className="tt">{s.icon} {s.t}</span>
                    {line && <span className={`ds${nudge ? ' nudge' : ''}`}>{line}</span>}
                  </>
                ) : (
                  <span className="tt">{s.icon} {i < cur ? '✓' : (s.when ?? '').replace(/^.*?, /, '').replace(/ ·.*$/, '')}</span>
                )}
              </span>
            )
          })}
        </div>
      )}
    </header>
  )
}

/** Bưu thiếp cảm ơn, thay thanh lịch trình sau khi đã hiện tên. Điện thoại: trên cây; máy tính: cột bên phải. */
export function Postcard({ view }: { view: TreeView }) {
  return (
    <section className="postcard" aria-label="Bưu thiếp cảm ơn">
      <div className="pc-in">
        <div className="pc-msg">
          <p>Cảm ơn bạn đã cùng tham gia mùa đầu tiên, cũng có thể là mùa cuối cùng chúng ta cùng chơi với nhau như một team.</p>
          <p>Chúc bạn Giáng sinh an lành và ấm áp nhé!</p>
        </div>
        <div className="pc-side">
          <div className="pc-post" aria-hidden>
            <svg className="pc-mark" viewBox="0 0 90 60" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="30" cy="30" r="25" />
              <circle cx="30" cy="30" r="19" />
              <path d="M57 18q6-5 12 0t12 0 8 0M57 27q6-5 12 0t12 0 8 0M57 36q6-5 12 0t12 0 8 0M57 45q6-5 12 0t12 0 8 0" />
              <text x="30" y="29" textAnchor="middle">24.12</text>
              <text x="30" y="40" textAnchor="middle">2026</text>
            </svg>
            <svg className="pc-stamp" viewBox="0 0 48 58">
              <rect x="1.5" y="1.5" width="45" height="55" fill="#fff" stroke="var(--paper)" strokeWidth="3" strokeDasharray="0 5" strokeLinecap="round" />
              <rect x="6" y="6" width="36" height="46" fill="var(--pine-700)" />
              <rect x="21.5" y="42" width="5" height="6" fill="var(--trunk)" />
              <path d="M24 14l8 11h-4l7 9h-4l6 9H11l6-9h-4l7-9h-4z" fill="var(--pine-500)" />
              <circle cx="21" cy="29" r="1.6" fill="var(--star)" /><circle cx="28" cy="35" r="1.6" fill="var(--berry)" /><circle cx="19" cy="39" r="1.6" fill="#fff" />
              <path transform="translate(18 7) scale(.5)" fill="var(--star)" d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
            </svg>
          </div>
          <dl>
            <div><dt>Gửi</dt><dd>{view.me?.nickname ?? 'Cả team'}</dd></div>
            <div><dt>Từ</dt><dd>{view.count} Santa</dd></div>
          </dl>
        </div>
      </div>
    </section>
  )
}

// ---------- Đèn, sticker: ngẫu nhiên, giữ nguyên trong lúc trang tự cập nhật ----------

export function useTreeDeco(cards: TreeCard[], counts: Round2Counts | null, pop: number | null): TreeDeco | undefined {
  // Xáo ngẫu nhiên chỉ ở trình duyệt, sau khi trang đã hiện (máy chủ dựng trang không có đèn).
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const slotsKey = mounted ? cards.map((c) => c.slot).join(',') : ''
  const orderRef = useRef<number[]>([])
  const looksRef = useRef<{ stickers: Map<number, string>; bulbs: Map<number, string> }>({
    stickers: new Map(),
    bulbs: new Map(),
  })
  const order = useMemo(() => {
    const slots = slotsKey ? slotsKey.split(',').map(Number) : []
    // Giữ thứ tự cũ cho thiệp đã có; thiệp mới (hiếm) xếp thêm vào cuối theo thứ tự ngẫu nhiên.
    const kept = orderRef.current.filter((s) => slots.includes(s))
    const fresh = shuffleLocal(slots.filter((s) => !kept.includes(s)))
    const next = [...kept, ...fresh]
    orderRef.current = next
    const stickers = shuffleLocal(STICKERS)
    next.forEach((slot, i) => {
      if (!looksRef.current.stickers.has(slot)) looksRef.current.stickers.set(slot, stickers[i % stickers.length])
      if (!looksRef.current.bulbs.has(slot)) looksRef.current.bulbs.set(slot, BULBS[Math.floor(Math.random() * BULBS.length)])
    })
    return next
  }, [slotsKey])
  if (!counts) return undefined
  return {
    lit: new Set(order.slice(0, counts.drawn)),
    stickers: looksRef.current.stickers,
    bulbs: looksRef.current.bulbs,
    pop,
  }
}

/** Thiệp sáng mới nhất (thiệp cuối trong thứ tự ngẫu nhiên đang sáng), để nảy nhẹ sau khi mình rút. */
export function newestLit(deco: TreeDeco | undefined): number | null {
  if (!deco || deco.lit.size === 0) return null
  return [...deco.lit][deco.lit.size - 1]
}

// ---------- Rút thiệp: popup, đèn chạy, thiệp mở ra ----------

type Stage = 'idle' | 'chase' | 'hit' | 'reveal'

export function useDrawFlow(cards: TreeCard[]) {
  const [stage, setStage] = useState<Stage>('idle')
  const [chase, setChase] = useState<TreeChase | null>(null)
  const [card, setCard] = useState<DrawnCard | null>(null)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const start = useCallback(async () => {
    setPending(true)
    setError(undefined)
    const res = await drawMyCardAction()
    setPending(false)
    if (res.error || !res.card) {
      setError(res.error ?? 'Có lỗi xảy ra, thử lại nhé.')
      return
    }
    const target = res.card.slot
    setCard(res.card)
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const slots = cards.map((c) => c.slot)
    if (reduce || slots.length < 2) {
      setStage('reveal')
      return
    }
    // Đèn nhảy qua các thiệp, nhanh rồi chậm dần (~4 giây), suýt dừng ở thiệp khác rồi dừng đúng thiệp được chia.
    const seq: number[] = []
    let prev = -1
    for (let i = 0; i < 19; i++) {
      let nx: number
      do nx = slots[Math.floor(Math.random() * slots.length)]
      while (nx === prev || nx === target)
      seq.push(nx)
      prev = nx
    }
    seq.push(target)
    setStage('chase')
    // Cuộn lên để thấy cả cây trong lúc đèn chạy.
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    let delay = 60
    let t = 450
    seq.forEach((slot, i) => {
      const before = i > 0 ? seq[i - 1] : null
      later(() => {
        setChase({ hot: slot, trail: before === null ? new Set() : new Set([before]), hit: false })
      }, t)
      delay *= 1.11
      t += delay
    })
    later(() => {
      setStage('hit')
      setChase({ hot: target, trail: new Set(), hit: true })
    }, t + 420)
    later(() => {
      setStage('reveal')
    }, t + 420 + 1600)
  }, [cards])

  const finish = useCallback(() => {
    setStage('idle')
    setChase(null)
    setCard(null)
  }, [])

  return { stage, chase, card, error, pending, start, finish }
}

export function DrawPopup({
  changed,
  pending,
  error,
  onDraw,
}: {
  changed: boolean
  pending: boolean
  error?: string
  onDraw: () => void
}) {
  return (
    <>
      <div className="overlay" aria-hidden />
      <section className="sheet draw-pop" role="dialog" aria-modal="true" aria-labelledby="draw-pop-title">
        <div className="pop-ic" aria-hidden>🎁</div>
        <h2 id="draw-pop-title">{changed ? 'Thiệp bạn tặng vừa đổi' : 'Tới lượt bạn rút thiệp!'}</h2>
        <p className="pnote">
          {changed
            ? 'Có người rút lui nên bạn được chia một tấm thiệp khác. Rút lại để xem nhé.'
            : 'Xem một mình thôi nhé. Bạn tặng ai là bí mật.'}
        </p>
        {error && <div className="err" role="alert">{error}</div>}
        <button type="button" className="btn" onClick={onDraw} disabled={pending} autoFocus>
          {pending ? 'Đang rút…' : changed ? 'Rút lại' : 'Rút thiệp'}
        </button>
      </section>
    </>
  )
}

export function ChaseBar({ stage, nickname }: { stage: Stage; nickname?: string }) {
  if (stage !== 'chase' && stage !== 'hit') return null
  return (
    <div className="dock" aria-live="polite">
      <div className="dock-msg">
        {stage === 'chase' ? 'Đèn đang tìm thiệp cho bạn…' : <>Đèn dừng ở <b>{nickname}</b>!</>}
      </div>
    </div>
  )
}

export function RevealSheet({ card, game, onDone }: { card: DrawnCard; game: PubGame; onDone: () => void }) {
  return (
    <>
      <div className="overlay" aria-hidden />
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="reveal-title">
        <div className="grip" aria-hidden />
        <div>
          <div className="kicker">Bạn sẽ tặng quà cho</div>
          <h2 id="reveal-title" className="reveal-nick">{card.nickname}</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="label">3 món quà mong muốn</div>
          {card.wishes.map((w, i) => <div className="wish" key={i}>{w}</div>)}
        </div>
        {card.note && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="label">Lưu ý cho người tặng</div>
            <div className="wish note">{card.note}</div>
          </div>
        )}
        <ul className="gift-notes">
          <li>Bạn chọn mua 1, 2 hay cả 3 món tuỳ theo bạn cân đối trong ngân sách nhé!</li>
          <li>Ngân sách: <strong>{game.budget}</strong></li>
        </ul>
        <button type="button" className="btn" onClick={onDone} autoFocus>OK, mua quà thôi!</button>
        <p className="foot" style={{ textAlign: 'center' }}>
          Xem lại lúc nào cũng được ở nút <b>{OPEN_LABEL}</b>.
        </p>
      </section>
    </>
  )
}

export function Toast({ text, onGone }: { text: string; onGone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onGone, 3600)
    return () => clearTimeout(t)
  }, [onGone])
  return <div className="toast-top" role="status">{text}</div>
}
