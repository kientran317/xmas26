'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { advanceRevealAction, revealAction, startRevealAction } from '@/app/actions'
import type { RevealState } from '@/lib/views'
import { StarFill } from './icons'
import { shuffleLocal } from './treeUtils'

// Màn quản trò chiếu cho cả team. Máy chủ giữ những gì đã lật và chỉ trả phần đó,
// nên tải lại trang vẫn ở đúng thiệp, và trình duyệt không có sẵn tên của thiệp chưa lật.
// Hai cách lật dùng lẫn nhau: nút chính đi nối vòng, bấm một nickname ở dải dưới thì mở đúng thiệp đó.

const ROLL_MS = 1900
const CONFETTI = ['var(--star)', 'var(--berry)', 'var(--paper)', 'var(--pine-500)']
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function RevealScreen({ initial, total, revealed }: { initial: RevealState | null; total: number; revealed: boolean }) {
  const [data, setData] = useState(initial)
  /** Đang xem lại thiệp này (nickname); null là thiệp đang lật hoặc màn kết. */
  const [look, setLook] = useState<string | null>(null)
  const [roll, setRoll] = useState<string | null>(null)
  const [landed, setLanded] = useState(0)
  const [error, setError] = useState<string>()
  const [publish, setPublish] = useState<'no' | 'ask' | 'busy' | 'done'>(revealed ? 'done' : 'no')
  const busy = useRef(false)
  const skip = useRef<(() => void) | null>(null)

  const current = data?.cards.at(-1)
  const doneCards = data?.cards.filter((x) => x.santa) ?? []
  const ended = !!data?.pairs

  const send = useCallback(
    async (pick?: string) => {
      busy.current = true
      setError(undefined)
      let timer: ReturnType<typeof setInterval> | undefined
      try {
        const flip = !data || pick !== undefined || !current || current.santa ? null : current.realName ? 'santa' : 'name'
        let wait: Promise<void> = Promise.resolve()
        if (data && flip && !calm()) {
          // Tên chạy qua chỉ gồm những tên còn có thể là đáp án.
          const used = new Set(data.cards.map((x) => (flip === 'name' ? x.realName : x.santa)))
          const pool = shuffleLocal(data.names.filter((n) => !used.has(n) && (flip === 'name' || n !== current?.realName)))
          if (pool.length > 1) {
            let k = 0
            setRoll(pool[0])
            timer = setInterval(() => setRoll(pool[++k % pool.length]), 95)
            wait = new Promise((done) => {
              skip.current = done
              setTimeout(done, ROLL_MS)
            })
          }
        }
        const [r] = await Promise.all([data ? advanceRevealAction(data.step, pick) : startRevealAction(), wait])
        if (r.error || !r.state) setError(r.error ?? 'Có lỗi xảy ra, bấm lại nhé.')
        else {
          setData(r.state)
          setLook(null)
          if (flip || r.state.pairs) setLanded((n) => n + 1)
        }
      } catch {
        setError('Mạng chập chờn, bấm lại nhé.')
      } finally {
        clearInterval(timer)
        setRoll(null)
        skip.current = null
        busy.current = false
      }
    },
    [data, current],
  )

  const next = useCallback(() => {
    if (busy.current) return skip.current?.() // bấm lần nữa khi tên đang chạy: dừng luôn
    if (look) return setLook(null) // đang xem lại: về thiệp đang lật
    if (!ended) send()
  }, [look, ended, send])

  const pick = (nickname: string) => {
    if (busy.current) return
    if (nickname === current?.nickname && !ended) return setLook(null)
    if (doneCards.some((x) => x.nickname === nickname)) return setLook(nickname)
    send(nickname)
  }

  /** Lùi lần lượt qua các thiệp đã lật xong. */
  const prev = useCallback(() => {
    if (busy.current || !data) return
    const past = data.cards.filter((x) => x.santa && (ended || x !== data.cards.at(-1)))
    const k = look ? past.findIndex((x) => x.nickname === look) : past.length
    if (k > 0) setLook(past[k - 1].nickname)
  }, [data, look, ended])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const onControl = ['BUTTON', 'A'].includes((e.target as HTMLElement)?.tagName)
      if (e.key === 'ArrowRight' || ((e.key === ' ' || e.key === 'Enter') && !onControl)) {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  const doPublish = async () => {
    setPublish('busy')
    const r = await revealAction().catch(() => ({ error: 'Mạng chập chờn, bấm lại nhé.' }))
    setError(r?.error)
    setPublish(r?.error ? 'ask' : 'done')
  }

  if (!data) {
    return (
      <main className="reveal rv-open">
        <OpeningTree />
        <div className="rv-open-t">
          <Brand />
          <h1>Giờ tặng quà!</h1>
          <ol>
            <li><b>Đoán</b> ai đứng sau nickname trên thiệp.</li>
            <li><b>Đoán tiếp</b> ai là Santa của người đó.</li>
            <li><b>Santa lên tặng quà</b>, rồi tới lượt Santa nhận quà.</li>
          </ol>
          <p className="rv-q">{total} Santa, {total} món quà</p>
          <button className="btn btn-lg" onClick={next}>Lật thiệp đầu tiên</button>
          {error && <div className="err" role="alert">{error}</div>}
          <a href="/quan-tro" className="rv-back">Về bảng quản trò</a>
        </div>
      </main>
    )
  }

  if (data.pairs && !look) {
    return (
      <main className="reveal rv-end">
        <Confetti key={landed} run={landed} />
        <Brand />
        <h1>Ai cũng đã gặp Santa của mình!</h1>
        <ul className="rv-pairs">
          {data.pairs.map((c, k) => (
            <li key={k}>
              <span className={c.santa.length > 14 ? 'lg' : ''}>{c.santa}</span>
              <Arrow />
              <span className={c.realName.length > 14 ? 'lg' : ''}>{c.realName}</span>
            </li>
          ))}
        </ul>
        <div className="rv-row">
          {publish === 'done' ? (
            <p className="rv-q">Đã hiện tên trên app của cả team. Giáng sinh vui vẻ!</p>
          ) : publish === 'no' ? (
            <button className="btn btn-lg" onClick={() => setPublish('ask')}>Hiện tên cho cả team</button>
          ) : (
            <>
              <p className="rv-q">Trên điện thoại, cả team sẽ xem được tên thật và Santa của từng thiệp. Không hoàn tác được.</p>
              <button className="btn btn-lg" onClick={doPublish} disabled={publish === 'busy'}>Hiện tên</button>
              <button className="btn-ghost btn-lg" onClick={() => setPublish('no')} disabled={publish === 'busy'}>Để sau</button>
            </>
          )}
          <a href="/quan-tro" className="rv-back">Về bảng quản trò</a>
        </div>
        {error && <div className="err" role="alert">{error}</div>}
      </main>
    )
  }

  const c = look ? data.cards.find((x) => x.nickname === look) : current
  if (!c) return null
  const { realName: name, santa } = c
  const known = new Map(data.cards.map((x) => [x.nickname, x]))
  const gave = data.cards.some((x) => x.santa === name)
  const no = look ? doneCards.findIndex((x) => x.nickname === look) + 1 : doneCards.length + (santa ? 0 : 1)
  const say = santa
    ? `Mời ${santa} mang món quà có nhãn “Gửi: ${c.nickname}” lên tặng ${name}.`
    : !name
      ? 'Cả team đoán thử trước khi lật.'
      : gave
        ? `${name} đã tặng quà xong, giờ tới lượt nhận. Ai là Santa của ${name}?`
        : `Cả team đoán thử: ai đã chuẩn bị quà cho ${name}?`

  return (
    <div className="reveal">
      <Confetti key={landed} run={santa && !look ? landed : 0} />
      <header className="rv-head">
        <Brand as="h1" />
        <span>Thiệp <b>{no}/{data.total}</b></span>
      </header>
      <main className="rv-stage">
        <section className="rv-card">
          <div className="label">Thiệp của</div>
          <Nickname text={c.nickname} />
          <ul>{c.wishes.map((w, k) => <li key={k}>{w}</li>)}</ul>
          {c.note && (
            <div>
              <div className="label">Lưu ý cho người tặng</div>
              <div className="rv-note">{c.note}</div>
            </div>
          )}
        </section>
        <section className="rv-side">
          <div className="rv-q">Người đứng sau nickname</div>
          <BigName text={name ?? roll ?? '?'} state={name ? 'on' : 'off'} />
          <div className={`rv-q${name ? '' : ' wait'}`}>Santa của {name ?? 'người này'}</div>
          <BigName
            text={santa ?? (name && roll) ?? '?'}
            state={santa ? 'santa' : name ? 'off' : 'wait'}
          />
          <p className="rv-say" aria-live="polite">{say}</p>
          <div className="rv-row">
            <button className="btn btn-lg" onClick={next}>
              {look ? (ended ? 'Về màn kết' : 'Về thiệp đang lật') : roll ? 'Đang lật…' : !name ? 'Lật tên' : !santa ? 'Lật Santa' : doneCards.length === data.total ? 'Xem cả vòng tặng quà' : 'Thiệp tiếp theo'}
            </button>
            <small>Bấm nút để lật nối vòng, hoặc bấm một nickname bên dưới để lật thiệp đó.</small>
          </div>
          {error && <div className="err" role="alert">{error}</div>}
        </section>
      </main>
      <footer className="rv-strip" style={{ ['--cols' as string]: Math.min(9, Math.max(3, Math.ceil(data.total / 2))) }}>
        {data.nicknames.map((n) => {
          const x = known.get(n)
          return (
            <button
              key={n}
              type="button"
              className={`${x?.santa ? 'on' : x?.realName ? 'half' : ''}${n === c.nickname ? ' cur' : ''}`}
              aria-label={`${n}${x?.realName ? `, ${x.realName}` : ''}: ${x?.santa ? 'xem lại' : 'lật thiệp này'}`}
              aria-current={n === c.nickname || undefined}
              onClick={(e) => {
                e.currentTarget.blur() // để phím cách sau đó vẫn là lật tiếp
                pick(n)
              }}
            >
              {n}
              {x?.realName && <b>{x.realName}</b>}
            </button>
          )
        })}
      </footer>
    </div>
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

const nameMax = (el: HTMLElement) => Math.min(112, el.clientHeight * 0.86)
const cssMax = (el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize)

function BigName({ text, state }: { text: string; state: 'off' | 'on' | 'santa' | 'wait' }) {
  const box = useOneLine(text, nameMax, 20)
  return (
    <div ref={box} className={`rv-name ${state}`}>
      <span key={state}>{text}</span>
    </div>
  )
}

function Nickname({ text }: { text: string }) {
  const box = useOneLine(text, cssMax, 20)
  return <h2 ref={box}><span>{text}</span></h2>
}

function Brand({ as: Tag = 'div' }: { as?: 'h1' | 'div' }) {
  return <Tag className="rv-brand"><StarFill size={30} /> Secret Santa | Tặng quà</Tag>
}

function Confetti({ run }: { run: number }) {
  const [bits, setBits] = useState<React.CSSProperties[]>([])
  useEffect(() => {
    if (!run || calm()) return
    setBits(
      Array.from({ length: 36 }, (_, k) => ({
        left: `${35 + Math.random() * 60}%`,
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

const Arrow = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="tặng">
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
)

const CARDS = [[150, 120], [110, 185], [190, 185], [80, 255], [150, 255], [220, 255], [50, 325], [117, 325], [183, 325], [250, 325]]
const OpeningTree = () => (
  <svg viewBox="0 0 300 440" aria-hidden className="rv-tree">
    <rect x="132" y="385" width="36" height="50" rx="5" fill="var(--trunk)" />
    <path d="M150 50L292 390H8z" fill="var(--pine-700)" />
    {CARDS.map(([x, y], k) => (
      <rect key={k} x={x - 24} y={y} width="48" height="34" rx="7" fill={k % 3 ? 'var(--paper)' : 'var(--star)'} />
    ))}
    <path transform="translate(114 6) scale(3)" fill="var(--star)" d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
  </svg>
)
