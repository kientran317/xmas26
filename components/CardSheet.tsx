'use client'

import { useEffect, useRef } from 'react'
import { Close } from './icons'

export function CardSheet({
  title,
  wishes,
  note,
  owner,
  santa,
  kicker,
  footer,
  actions,
  onClose,
}: {
  title: string
  /** Dòng nhỏ màu đỏ phía trên tên thiệp, ví dụ "Thiệp của bạn". */
  kicker?: string
  wishes: string[]
  note?: string
  owner?: string
  /** Tên thật của người tặng, sau khi đã hiện tên cho cả team. */
  santa?: string
  footer?: React.ReactNode
  actions?: React.ReactNode
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <>
      <div className="overlay" onClick={onClose} aria-hidden />
      <section className="sheet" role="dialog" aria-modal="true" aria-label={`Thiệp của ${title}`}>
        <div className="grip" aria-hidden />
        <div className="sheet-head">
          <div>
            {kicker && <div className="kicker">{kicker}</div>}
            <h2>{title}</h2>
          </div>
          <button ref={closeRef} type="button" className="close" aria-label="Đóng thiệp" onClick={onClose}>
            <Close />
          </button>
        </div>
        {owner && (
          <dl className="who">
            <div><dt>Đây là</dt><dd>{owner}</dd></div>
            {santa && <div><dt>Santa tặng quà</dt><dd>{santa}</dd></div>}
          </dl>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="label">3 món quà mong muốn</div>
          {wishes.map((w, i) => (
            <div className="wish" key={i}>{w}</div>
          ))}
        </div>
        {note ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="label">Lưu ý cho người tặng</div>
            <div className="wish note">{note}</div>
          </div>
        ) : null}
        {actions}
        {footer && <p className="foot">{footer}</p>}
      </section>
    </>
  )
}
