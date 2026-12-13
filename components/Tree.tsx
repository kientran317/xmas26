'use client'

import { packRowsClient, splitNick } from './treeUtils'
import { StarFill } from './icons'
import type { TreeCard } from '@/lib/views'

export function Tree({
  cards,
  onOpen,
  hrefFor,
}: {
  cards: TreeCard[]
  onOpen?: (c: TreeCard) => void
  hrefFor?: (c: TreeCard) => string | null
}) {
  const rows = packRowsClient(cards)
  const cols = Math.max(1, ...rows.map((r) => r.length))
  return (
    <div className="tree" style={{ ['--cols' as string]: cols }} data-dense={cols >= 5 ? '1' : '0'}>
      <div className="tree-shape" aria-hidden />
      <div className="tree-trunk" aria-hidden />
      <StarFill className="tree-star" />
      {cards.length === 0 ? (
        <p className="tree-empty">Cây còn trống. Thiệp đầu tiên sẽ treo ở đây.</p>
      ) : (
        <div className="tree-rows" role="list" aria-label="Thiệp trên cây">
          {rows.map((row, i) => (
            <div className="tree-row" key={i}>
              {row.map((c) => {
                const [a, b] = splitNick(c.nickname)
                // Không tô sáng thiệp của mình hay thiệp được gán: ảnh chụp màn hình cây sẽ lộ ai là ai.
                // Chỉ trình đọc màn hình đọc nhãn này.
                const cls = 'tag'
                const extra = c.mine ? ', thiệp của bạn' : c.assigned ? ', thiệp bạn rút được' : ''
                const label = `${c.nickname}${c.realName ? `, của ${c.realName}` : ''}${extra}`
                const inner = (
                  <>
                    <span>{a}</span>
                    <span>{b}</span>
                    {c.realName && <span className="rn">{c.realName}</span>}
                  </>
                )
                const href = hrefFor?.(c)
                return (
                  <div role="listitem" key={c.nickname} style={{ display: 'contents' }}>
                    {href ? (
                      <a className={cls} href={href} aria-label={label}>{inner}</a>
                    ) : (
                      <button type="button" className={cls} aria-label={label} onClick={() => onOpen?.(c)}>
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
    </div>
  )
}
