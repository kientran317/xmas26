'use client'

import { useActionState } from 'react'
import { joinAction, type ActionState } from '@/app/actions'

export function JoinForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(joinAction, undefined)
  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label htmlFor="ten" className="label">Bước 2 · Tên của bạn</label>
        <input id="ten" name="name" className="in" type="text" maxLength={40} required autoComplete="nickname"
          placeholder="Tên mọi người vẫn gọi bạn trong team" />
      </div>
      <Gets />
      {state?.error && <div className="err" role="alert">{state.error}</div>}
      <button className="btn" type="submit" disabled={pending} style={{ marginTop: 'auto' }}>
        {pending ? 'Đang gán nickname...' : 'Tham gia'}
      </button>
    </form>
  )
}

export function Gets() {
  return (
    <div className="gets">
      <div className="label">Ngay sau khi bấm, bạn nhận được</div>
      <div>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8372D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>
        <span>Một nickname Giáng sinh ngẫu nhiên</span>
      </div>
      <div>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8372D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 10h10M7 14h6" /></svg>
        <span>Một tấm thiệp để ghi 3 món quà bạn mong muốn</span>
      </div>
    </div>
  )
}
