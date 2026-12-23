'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { advanceRevealAction, revealAction, startRevealAction } from '@/app/actions'
import type { RevealState } from '@/lib/views'
import { useTreeDeco } from './Round2'
import { Tree, type TreeChase } from './Tree'
import { GiftPile, StarApex } from './TreeDeco'
import { Close } from './icons'
import { shuffleLocal } from './treeUtils'

// Màn quản trò chiếu cho cả team: chính là cây thông mọi người vẫn thấy, chạm thiệp thì thiệp mở ra.
// Máy chủ giữ những gì đã lật và chỉ trả phần đó, nên tải lại trang vẫn ở đúng thiệp,
// và trình duyệt không có sẵn tên của thiệp chưa lật.
// Hai cách lật dùng lẫn nhau: nút chính đi nối vòng (đèn chạy tới thiệp kế), chạm một thiệp thì mở đúng thiệp đó.

const ROLL_MS = 1900
const CONFETTI = ['var(--star)', 'var(--berry)', 'var(--paper)', 'var(--pine-500)']
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function RevealScreen({
  initial,
  tags,
  names,
  revealed,
}: {
  initial: RevealState | null
  /** Thiệp trên cây, đúng thứ tự cây ở trang chủ. */
  tags: { slot: number; nickname: string }[]
  /** Tên mọi người theo bảng chữ cái, không nối với nickname. */
  names: string[]
  revealed: boolean
}) {
  const total = tags.length
  const [data, setData] = useState(initial)
  const current = data?.cards.at(-1)
  const ended = !!data?.pairs
  /** Nickname của thiệp đang mở; null là đang nhìn cây. Tải lại trang giữa chừng thì mở lại thiệp đang lật dở. */
  const [open, setOpen] = useState<string | null>(!ended && current && !current.santa ? current.nickname : null)
  const [roll, setRoll] = useState<string | null>(null)
  const [chase, setChase] = useState<TreeChase | null>(null)
  const [landed, setLanded] = useState(0)
  const [error, setError] = useState<string>()
  const [publish, setPublish] = useState<'no' | 'ask' | 'busy' | 'done'>(revealed ? 'done' : 'no')
  const busy = useRef(false)
  const skip = useRef<(() => void) | null>(null)

  const known = new Map(data?.cards.map((x) => [x.nickname, x]))
  const done = data?.cards.filter((x) => x.santa).length ?? 0
  const isDone = (nickname: string) => !!known.get(nickname)?.santa
  const cards = tags.map((t) => ({ ...t, realName: known.get(t.nickname)?.realName ?? undefined, santa: known.get(t.nickname)?.santa ?? undefined }))
  const counts = { total, drawn: done, ready: total }
  const looks = useTreeDeco(cards, counts, null)
  const deco = looks && { ...looks, lit: new Set(tags.filter((t) => isDone(t.nickname)).map((t) => t.slot)) }

  /** Đèn nhảy qua các thiệp chưa lật rồi dừng ở thiệp kế, như lúc rút thiệp ở Vòng 2 nhưng nhanh hơn. */
  const runLights = async (target: number) => {
    if (calm()) return
    let fast = false
    const sleep = (ms: number) =>
      new Promise<void>((ok) => {
        if (fast) return ok()
        skip.current = () => {
          fast = true
          ok()
        }
        setTimeout(ok, ms)
      })
    const slots = tags.filter((t) => t.slot !== target && !isDone(t.nickname)).map((t) => t.slot)
    let prev = -1
    let delay = 70
    for (let i = 0; i < 12 && slots.length > 1 && !fast; i++) {
      let hot: number
      do hot = slots[Math.floor(Math.random() * slots.length)]
      while (hot === prev)
      setChase({ hot, trail: new Set([prev]), hit: false })
      prev = hot
      await sleep(delay)
      delay *= 1.13
    }
    setChase({ hot: target, trail: new Set(), hit: true })
    await sleep(1000)
  }

  const send = async (pick?: string) => {
    busy.current = true
    setError(undefined)
    let timer: ReturnType<typeof setInterval> | undefined
    try {
      const flip = !data || pick !== undefined || !current || current.santa ? null : current.realName ? 'santa' : 'name'
      let wait: Promise<void> = Promise.resolve()
      if (!flip && pick === undefined) setOpen(null) // đóng thiệp để thấy đèn chạy trên cây
      if (data && flip && !calm()) {
        // Tên chạy qua chỉ gồm những tên còn có thể là đáp án.
        const used = new Set(data.cards.map((x) => (flip === 'name' ? x.realName : x.santa)))
        const pool = shuffleLocal(data.names.filter((n) => !used.has(n) && (flip === 'name' || n !== current?.realName)))
        if (pool.length > 1) {
          let k = 0
          setRoll(pool[0])
          timer = setInterval(() => setRoll(pool[++k % pool.length]), 95)
          wait = new Promise((ok) => {
            skip.current = ok
            setTimeout(ok, ROLL_MS)
          })
        }
      }
      const [r] = await Promise.all([data ? advanceRevealAction(data.step, pick) : startRevealAction(), wait])
      if (r.error || !r.state) return setError(r.error ?? 'Có lỗi xảy ra, bấm lại nhé.')
      const card = r.state.cards.at(-1)
      if (r.state.pairs) setOpen(null)
      else if (card && !flip) {
        const tag = tags.find((t) => t.nickname === card.nickname)
        if (tag && pick === undefined) await runLights(tag.slot)
        setOpen(card.nickname)
      }
      setData(r.state)
      if (flip === 'santa' || r.state.pairs) setLanded((n) => n + 1)
    } catch {
      setError('Mạng chập chờn, bấm lại nhé.')
    } finally {
      clearInterval(timer)
      setRoll(null)
      setChase(null)
      skip.current = null
      busy.current = false
    }
  }

  const card = open ? known.get(open) : undefined
  /** Đang xem lại một thiệp đã lật xong từ trước. */
  const review = !!card?.santa && (ended || card !== current)

  const next = () => {
    if (busy.current) return skip.current?.() // bấm lần nữa khi tên hay đèn đang chạy: dừng luôn
    if (review) return setOpen(null)
    if (ended) return
    if (!open && current && !current.santa) return setOpen(current.nickname) // mở lại thiệp đang lật dở
    send()
  }

  const pick = (nickname: string) => {
    if (busy.current) return
    if (!data) return setError('Bấm Lật thiệp đầu tiên để bắt đầu trước nhé.')
    if (isDone(nickname) || (nickname === current?.nickname && !ended)) return setOpen(nickname)
    send(nickname)
  }

  const close = useCallback(() => {
    if (!busy.current) setOpen(null)
  }, [])

  const keys = useRef({ next, close })
  keys.current = { next, close }
  const started = !!data
  useEffect(() => {
    if (!started) return // chưa bắt đầu: chỉ nút trên màn mới bắt đầu được, tránh chạm nhầm bàn phím
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const onControl = ['BUTTON', 'A'].includes((e.target as HTMLElement)?.tagName)
      if (e.key === 'Escape') keys.current.close()
      else if (e.key === 'ArrowRight' || ((e.key === ' ' || e.key === 'Enter') && !onControl)) {
        e.preventDefault()
        keys.current.next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started])

  const doPublish = async () => {
    setPublish('busy')
    const r = await revealAction().catch(() => ({ error: 'Mạng chập chờn, bấm lại nhé.' }))
    setError(r?.error)
    setPublish(r?.error ? 'ask' : 'done')
  }

  const err = error && <div className="err" role="alert">{error}</div>
  const owners = new Set(data?.cards.map((x) => x.realName))
  const nextLabel = done === total ? 'Xem cả cây sáng đèn' : 'Thiệp tiếp theo'

  return (
    <main className="reveal">
      <Confetti key={landed} run={landed} />
      <header className="c-title">
        <h1>🎅🏿 Secret Santa | Tặng quà</h1>
        <span />
        <a href="/quan-tro" className="c-admin">Quản trò</a>
      </header>
      <div className="rv-body">
        <section className="rv-treebox" aria-label="Cây thông">
          <Tree
            cards={cards}
            onOpen={(c) => pick(c.nickname)}
            deco={deco}
            chase={chase}
            apex={<StarApex counts={counts} quiet />}
            base={<GiftPile count={counts.ready} />}
          />
        </section>
        <aside className="rv-aside">
          {ended ? (
            <>
              <h2>Ai cũng đã gặp Santa của mình!</h2>
              {publish === 'done' ? (
                <p>Đã hiện tên trên app của cả team. Giáng sinh vui vẻ!</p>
              ) : publish === 'no' ? (
                <button className="btn btn-lg" onClick={() => setPublish('ask')}>Hiện tên cho cả team</button>
              ) : (
                <>
                  <p>Trên điện thoại, cả team sẽ xem được tên thật và Santa của từng thiệp. Không hoàn tác được.</p>
                  <button className="btn btn-lg" onClick={doPublish} disabled={publish === 'busy'}>Hiện tên</button>
                  <button className="btn-ghost btn-lg" onClick={() => setPublish('no')} disabled={publish === 'busy'}>Để sau</button>
                </>
              )}
              <p className="muted-d">Chạm vào thiệp để xem lại.</p>
            </>
          ) : (
            <>
              {data ? (
                <div className="count"><b>{done}/{total}</b><span>thiệp đã lật</span></div>
              ) : (
                <h2>Giờ tặng quà!</h2>
              )}
              <button className="btn btn-lg" onClick={next}>
                {chase ? 'Đèn đang tìm thiệp…' : !data ? 'Lật thiệp đầu tiên' : current && !current.santa ? 'Lật tiếp thiệp đang mở' : nextLabel}
              </button>
              <p className="muted-d">
                {data ? 'Bấm nút để đèn chạy tới người kế tiếp, hoặc chạm một thiệp trên cây để mở thiệp đó.' : 'Đoán ai đứng sau nickname, đoán tiếp ai là Santa, rồi Santa lên tặng quà.'}
              </p>
            </>
          )}
          {err}
          {data?.pairs ? (
            <div className="names-panel">
              <h2>Ai tặng ai</h2>
              <ul className="rv-pairs">
                {data.pairs.map((c, i) => <li key={i}>{c.santa} <i aria-label="tặng">→</i> <b>{c.realName}</b></li>)}
              </ul>
            </div>
          ) : (
            <div className="names-panel">
              <h2>{names.length} Santa đang chơi</h2>
              <div className="names">
                {names.map((n, i) => <span key={i} className={owners.has(n) ? 'out' : ''}>{n}</span>)}
              </div>
              {data && <p className="muted-d">Tên mờ là người đã lộ nickname.</p>}
            </div>
          )}
        </aside>
      </div>

      {card && (
        <>
          <div className="overlay" onClick={close} aria-hidden />
          <section className="sheet rv-sheet" role="dialog" aria-modal="true" aria-label={`Thiệp của ${card.nickname}`}>
            <div className="sheet-head">
              <div>
                <div className="kicker">Thiệp của</div>
                <Nickname text={card.nickname} />
              </div>
              <button type="button" className="close" aria-label="Đóng thiệp, về cây thông" onClick={close}><Close /></button>
            </div>
            <div className="rv-wishes">
              <div>
                <div className="label">3 món quà mong muốn</div>
                {card.wishes.map((w, i) => <div className="wish" key={i}>{w}</div>)}
              </div>
              {card.note && (
                <div>
                  <div className="label">Lưu ý cho người tặng</div>
                  <div className="wish note">{card.note}</div>
                </div>
              )}
            </div>
            <div className="rv-who">
              <Flip label="Đây là" value={card.realName} roll={roll} active={!card.realName} onFlip={next} />
              <Flip label="Santa tặng quà" value={card.santa} roll={roll} active={!!card.realName && !card.santa} onFlip={next} />
            </div>
            <p className="rv-say" aria-live="polite">
              {card.santa
                ? `Mời ${card.santa} mang món quà có nhãn “Gửi: ${card.nickname}” lên tặng ${card.realName}.`
                : card.realName
                  ? `Cả team đoán thử: ai là Santa của ${card.realName}?`
                  : 'Cả team đoán thử: ai đứng sau nickname này?'}
            </p>
            {err}
            <button key={card.nickname} type="button" className="btn btn-lg" onClick={next} autoFocus>
              {review ? 'Quay lại cây thông' : roll ? 'Đang lật…' : !card.realName ? 'Lật tên' : !card.santa ? 'Lật Santa' : nextLabel}
            </button>
          </section>
        </>
      )}
    </main>
  )
}

/** Ô tên úp: chạm để lật. Lật rồi thì chỉ còn là chữ. */
function Flip({ label, value, roll, active, onFlip }: { label: string; value: string | null; roll: string | null; active: boolean; onFlip: () => void }) {
  const inner = (
    <>
      <span className="label">{label}</span>
      <BigName text={value ?? (active ? roll : null) ?? '?'} on={!!value} />
    </>
  )
  return active ? (
    <button type="button" className="rv-flip act" onClick={onFlip} aria-label={`${label}: chạm để lật`}>{inner}</button>
  ) : (
    <div className={`rv-flip${value ? '' : ' wait'}`}>{inner}</div>
  )
}

/** Thu nhỏ chữ để luôn nằm gọn trên một dòng; ngắn thì giữ cỡ lớn nhất. */
function useOneLine(text: string, max: (el: HTMLElement) => number, min: number) {
  const box = useRef<HTMLDivElement & HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const el = box.current
      const span = el?.firstElementChild as HTMLElement | null
      if (!el || !span) return
      el.style.fontSize = ''
      const top = max(el)
      el.style.fontSize = `${top}px`
      if (span.offsetWidth > el.clientWidth)
        el.style.fontSize = `${Math.max(min, Math.floor((top * el.clientWidth) / span.offsetWidth) - 1)}px`
    }
    fit()
    window.addEventListener('resize', fit)
    document.fonts?.ready.then(fit)
    return () => window.removeEventListener('resize', fit)
  }, [text, max, min])
  return box
}

const nameMax = (el: HTMLElement) => el.clientHeight * 0.86
const cssMax = (el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize)

function BigName({ text, on }: { text: string; on: boolean }) {
  const box = useOneLine(text, nameMax, 18)
  return (
    <div ref={box} className={`rv-name${on ? ' on' : ''}`}>
      <span key={String(on)}>{text}</span>
    </div>
  )
}

function Nickname({ text }: { text: string }) {
  const box = useOneLine(text, cssMax, 20)
  return <h2 ref={box}><span>{text}</span></h2>
}

function Confetti({ run }: { run: number }) {
  const [bits, setBits] = useState<React.CSSProperties[]>([])
  useEffect(() => {
    if (!run || calm()) return
    setBits(
      Array.from({ length: 36 }, (_, k) => ({
        left: `${15 + Math.random() * 70}%`,
        top: `${10 + Math.random() * 25}%`,
        background: CONFETTI[k % CONFETTI.length],
        animationDelay: `${Math.random() * 0.25}s`,
        ['--x' as string]: `${Math.random() * 160 - 80}px`,
      })),
    )
    const t = setTimeout(() => setBits([]), 2100)
    return () => clearTimeout(t)
  }, [run])
  return <>{bits.map((s, k) => <i key={k} className="rv-bit" style={s} aria-hidden />)}</>
}
