'use client'

import { useState, useTransition } from 'react'
import { giftReadyAction } from '@/app/actions'
import { Check } from './icons'

export function GiftReady({ initial }: { initial: boolean }) {
  const [ready, setReady] = useState(initial)
  const [error, setError] = useState<string>()
  const [pending, start] = useTransition()
  const toggle = (v: boolean) =>
    start(async () => {
      const r = await giftReadyAction(v)
      if (r?.error) setError(r.error)
      else {
        setError(undefined)
        setReady(v)
      }
    })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {error && <div className="err" role="alert">{error}</div>}
      {ready ? (
        <div className="ok-box" style={{ justifyContent: 'space-between' }} role="status">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check /> Bạn đã chuẩn bị quà</span>
          <button className="linkbtn" disabled={pending} onClick={() => toggle(false)}>Bỏ đánh dấu</button>
        </div>
      ) : (
        <button className="btn" disabled={pending} onClick={() => toggle(true)}>
          <Check /> Đã chuẩn bị quà
        </button>
      )}
    </div>
  )
}
