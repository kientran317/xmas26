'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { revealAction } from '@/app/actions'
import type { RevealCard } from '@/lib/views'
import { StarFill } from './icons'
import { splitNick } from './treeUtils'

// Màn công bố chạy trên máy quản trò. Lật thiệp ở đây không đổi gì trên máy chủ;
// chỉ nút "Công bố cho cả team" mới chuyển cuộc chơi sang giai đoạn đã công bố.
export function RevealScreen({ cards, revealed }: { cards: RevealCard[]; revealed: boolean }) {
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)
  const [published, setPublished] = useState(revealed)
  const [error, setError] = useState<string>()
  const [pending, start] = useTransition()
  const total = cards.length
  const last = i === total - 1
  const c = cards[i]

  const next = useCallback(() => {
    if (!shown) setShown(true)
    else if (!last) {
      setI(i + 1)
      setShown(false)
    }
  }, [shown, last, i])

  const prev = useCallback(() => {
    if (shown) setShown(false)
    else if (i > 0) {
      setI(i - 1)
      setShown(true)
    }
  }, [shown, i])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'BUTTON') return
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  const publish = () => {
    if (!window.confirm('Hiện tên cho cả team? App của mọi người sẽ hiện ai đứng sau nickname nào. Không hoàn tác được.')) return
    start(async () => {
      const r = await revealAction()
      if (r?.error) setError(r.error)
      else setPublished(true)
    })
  }

  if (!c) return null
  const [a, b] = splitNick(c.nickname)

  return (
    <div className="reveal">
      <header className="reveal-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <StarFill size={36} />
          <h1>Bắt đầu tặng quà</h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, fontSize: 15, color: 'var(--sage-100)' }}>
          <span>
            Thiệp <strong style={{ font: '800 22px/1 var(--font-display)', color: 'var(--star)' }}>{i + 1}/{total}</strong>
          </span>
          <a href="/quan-tro" style={{ fontWeight: 600 }}>Về bảng quản trò</a>
        </div>
      </header>

      <main className="reveal-main">
        <div className="reveal-card">
          <div className="label" style={{ fontSize: 15 }}>Ai đứng sau nickname này?</div>
          <h2>{a}<br />{b}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
            <div className="label" style={{ fontSize: 14 }}>3 món quà mong muốn</div>
            {c.wishes.map((w, k) => <div className="wish" key={k}>{w}</div>)}
          </div>
          {c.note && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="label" style={{ fontSize: 14 }}>Lưu ý cho người tặng</div>
              <div className="wish note">{c.note}</div>
            </div>
          )}
        </div>
        <div className="reveal-side" aria-live="polite">
          <div style={{ fontSize: 22, fontWeight: 500, color: 'var(--sage-100)' }}>Đó là</div>
          {shown ? (
            <>
              <div className="reveal-name">{c.realName}</div>
              <p style={{ fontSize: 18, lineHeight: 1.5 }}>
                Mời {c.realName} lên nhận món quà có nhãn “Gửi: {c.nickname}”.
              </p>
            </>
          ) : (
            <>
              <div className="reveal-name hidden" aria-label="Chưa lật">?</div>
              <p style={{ fontSize: 18, lineHeight: 1.5, color: 'var(--sage-100)' }}>Cả team đoán thử trước khi lật.</p>
            </>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 12 }}>
            <button className="btn btn-lg" onClick={next} disabled={shown && last}>
              {!shown ? 'Lật thiệp này' : last ? 'Đã lật hết' : 'Thiệp tiếp theo'}
            </button>
            {published ? (
              <span className="btn-ghost btn-lg" style={{ opacity: 0.8 }}>Đã hiện tên cho cả team</span>
            ) : (
              <button className="btn-ghost btn-lg" onClick={publish} disabled={pending}>
                Hiện tên cho cả team
              </button>
            )}
          </div>
          {error && <div className="err" role="alert">{error}</div>}
          <div style={{ fontSize: 14, color: 'var(--sage-100)' }}>
            Thứ tự lật là ngẫu nhiên. Màn này không cho biết ai tặng ai. Phím mũi tên trái phải để lật lui, lật tới.
          </div>
        </div>
      </main>

      <footer className="reveal-strip">
        {cards.map((x, k) => {
          const done = k < i || (k === i && shown)
          return (
            <div key={x.nickname} className={`${done ? 'done' : ''}${k === i ? ' cur' : ''}`}>
              <span className="n">{x.nickname}</span>
              {done && <span className="r">{x.realName}</span>}
            </div>
          )
        })}
      </footer>
    </div>
  )
}
