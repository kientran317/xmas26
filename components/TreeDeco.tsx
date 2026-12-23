'use client'

// Trang trí cây Vòng 2: ngôi sao sáng dần kèm số đếm hai bên, hộp quà dưới gốc cây.
// Mọi thứ ở đây chỉ dựa vào con số, không gắn với thiệp cụ thể nào.

import { useEffect, useState } from 'react'
import type { Round2Counts } from '@/lib/views'
import { starBrightness, starFill, starPercent } from './treeUtils'

const STAR = 'M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z'
const GIFT_COLORS: [string, string][] = [
  ['#C8372D', '#F2B84B'],
  ['#F2B84B', '#C8372D'],
  ['#FFFDF7', '#C8372D'],
  ['#4E9A80', '#FFFDF7'],
]

/** quiet: sau buổi tặng quà chỉ còn ngôi sao sáng trọn, không cần số đếm hai bên. */
export function StarApex({ counts, quiet }: { counts: Round2Counts; quiet?: boolean }) {
  const { total, drawn, ready } = counts
  const full = total > 0 && drawn >= total
  const b = starBrightness(drawn, total)
  // Phần sao tô vàng từ dưới lên: clip phía trên theo tỉ lệ trong khung 24px của hình sao (cao từ 2 tới 20,6).
  const clipTop = ((2 + (1 - starFill(drawn, total)) * 18.6) / 24) * 100
  return (
    <div className="apex">
      <div className="stat l">
        {!quiet && (
          <>
            <b>💡 {drawn}/{total}</b>
            <span>đã rút thiệp</span>
          </>
        )}
      </div>
      <div
        className={`star${full ? ' full' : ''}`}
        style={{ ['--b' as string]: b.toFixed(3), ['--clip' as string]: `${clipTop.toFixed(1)}%` }}
        role="img"
        aria-label={full ? 'Ngôi sao đã sáng hết' : `Ngôi sao sáng ${starPercent(drawn, total)}%`}
      >
        <svg className="s0" viewBox="0 0 24 24" aria-hidden><path d={STAR} /></svg>
        <svg className="s1" viewBox="0 0 24 24" aria-hidden><path d={STAR} /></svg>
        {!full && <span className="pct" aria-hidden>{starPercent(drawn, total)}%</span>}
      </div>
      <div className="stat r">
        {!quiet && (
          <>
            <b>🎁 {ready}/{total}</b>
            <span>quà dưới gốc cây</span>
          </>
        )}
      </div>
    </div>
  )
}

/** Hộp quà dưới gốc cây, xếp thành hai đống hai bên thân cây. Màu và dáng ngẫu nhiên mỗi lần mở trang. */
export function GiftPile({ count, dropLast }: { count: number; dropLast?: boolean }) {
  // Màu, dáng ngẫu nhiên: chỉ tạo ở trình duyệt để máy chủ và trình duyệt dựng trang giống nhau.
  const [looks, setLooks] = useState<{ c: [string, string]; r: number; w: number; h: number }[]>([])
  useEffect(() => {
    setLooks(
      Array.from({ length: 40 }, () => ({
        c: GIFT_COLORS[Math.floor(Math.random() * GIFT_COLORS.length)],
        r: Math.floor(Math.random() * 17) - 8,
        w: 15 + Math.floor(Math.random() * 6),
        h: 13 + Math.floor(Math.random() * 5),
      })),
    )
  }, [])
  const left: React.ReactNode[] = []
  const right: React.ReactNode[] = []
  for (let i = 0; i < Math.min(count, looks.length); i++) {
    const g = looks[i]
    const el = (
      <i
        key={i}
        className={`gift${dropLast && i === count - 1 ? ' drop' : ''}`}
        style={{
          ['--c1' as string]: g.c[0],
          ['--c2' as string]: g.c[1],
          ['--r' as string]: `${g.r}deg`,
          ['--w' as string]: `${g.w}px`,
          ['--h' as string]: `${g.h}px`,
        }}
      />
    )
    if (i % 2 === 0) left.push(el)
    else right.push(el)
  }
  return (
    <div className="gifts" aria-hidden>
      <div className="gl">{left}</div>
      <div className="gr">{right}</div>
    </div>
  )
}
