'use client'

import type { ReactNode } from 'react'
import { shapeRows, splitNick } from './treeUtils'
import { StarFill } from './icons'
import type { TreeCard } from '@/lib/views'

/** Trang trí Vòng 2: đèn sáng ở thiệp nào là ngẫu nhiên (không cho biết thiệp nào đã có người rút). */
export interface TreeDeco {
  lit: Set<number>
  stickers: Map<number, string>
  bulbs: Map<number, string>
  /** Thiệp vừa sáng thêm: nảy nhẹ. */
  pop?: number | null
}

/** Màn đèn chạy: cây tối lại, một ánh đèn nhảy qua các thiệp. */
export interface TreeChase {
  hot: number | null
  trail: Set<number>
  /** Đèn đã dừng: thiệp được chọn sáng rực và rung. */
  hit: boolean
}

export function Tree({
  cards,
  onOpen,
  hrefFor,
  deco,
  chase,
  apex,
  base,
}: {
  cards: TreeCard[]
  onOpen?: (c: TreeCard) => void
  hrefFor?: (c: TreeCard) => string | null
  deco?: TreeDeco
  chase?: TreeChase | null
  /** Thay ngôi sao mặc định (Vòng 2: ngôi sao sáng dần và số đếm hai bên). */
  apex?: ReactNode
  /** Vẽ dưới gốc cây (Vòng 2: hộp quà). */
  base?: ReactNode
}) {
  const rows = shapeRows(cards)
  const cols = Math.max(1, ...rows.map((r) => r.length))
  const cls = ['tree']
  if (deco) cls.push('r2')
  if (chase) cls.push('dark')
  return (
    <div className={cls.join(' ')} style={{ ['--cols' as string]: cols }} data-dense={cols >= 5 ? '1' : '0'}>
      <div className="tree-shape" aria-hidden />
      <div className="tree-trunk" aria-hidden />
      {apex ?? <StarFill className="tree-star" />}
      {cards.length === 0 ? (
        <p className="tree-empty">Cây còn trống. Thiệp đầu tiên sẽ treo ở đây.</p>
      ) : (
        <div className="tree-rows" role="list" aria-label="Thiệp trên cây">
          {rows.map((row, i) => (
            <div className="tree-row" key={i}>
              {row.map((c) => {
                const [a, b] = splitNick(c.nickname)
                // Không tô sáng thiệp của mình hay thiệp được gán: ảnh chụp màn hình cây sẽ lộ ai là ai.
                // Đèn Vòng 2 sáng ở thiệp ngẫu nhiên nên không nói gì về thiệp cụ thể.
                const tc = ['tag']
                if (deco?.lit.has(c.slot)) tc.push('lit')
                if (deco?.pop === c.slot) tc.push('pop')
                if (chase?.hot === c.slot) tc.push(chase.hit ? 'hot hit' : 'hot')
                if (chase?.trail.has(c.slot)) tc.push('trail')
                const extra = c.mine ? ', thiệp của bạn' : c.assigned ? ', thiệp bạn rút được' : ''
                const label = `${c.nickname}${c.realName ? `, của ${c.realName}` : ''}${extra}`
                const inner = (
                  <>
                    {deco && (
                      <>
                        <i className="bulb" aria-hidden style={{ ['--bulb' as string]: deco.bulbs.get(c.slot) }} />
                        <i className="stk" aria-hidden>{deco.stickers.get(c.slot)}</i>
                      </>
                    )}
                    {chase?.hit && chase.hot === c.slot && (
                      <>
                        <i className="spk a" aria-hidden>✨</i>
                        <i className="spk b" aria-hidden>✨</i>
                        <i className="spk c" aria-hidden>✨</i>
                      </>
                    )}
                    <span>{a}</span>
                    <span>{b}</span>
                    {c.realName && <span className="rn">{c.realName}</span>}
                  </>
                )
                const href = hrefFor?.(c)
                return (
                  <div role="listitem" key={c.nickname} style={{ display: 'contents' }}>
                    {href ? (
                      <a className={tc.join(' ')} href={href} aria-label={label}>{inner}</a>
                    ) : (
                      <button
                        type="button"
                        className={tc.join(' ')}
                        aria-label={label}
                        onClick={() => onOpen?.(c)}
                        style={{ ['--d' as string]: `${((c.slot * 0.37) % 2).toFixed(2)}s` }}
                      >
                        {inner}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
      {base}
    </div>
  )
}
