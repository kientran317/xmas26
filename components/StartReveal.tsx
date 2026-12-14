'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { startRevealAction } from '@/app/actions'

// Màn công bố là chỗ duy nhất quản trò thấy tên thật đi kèm nickname trước khi công bố.
// Vì vậy phải bấm mở, và mốc mở hiện trên app của mọi người.
export function StartReveal() {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string>()
  return (
    <main className="screen" style={{ justifyContent: 'center', gap: 16 }}>
      <div className="info">
        <strong>Mở màn công bố?</strong>
        <span className="muted-d">
          Màn này lật từng thiệp để hiện tên thật, nên chỉ mở khi cả team đã tập trung trước màn hình chung.
        </span>
        <span className="muted-d">
          Khi bạn mở, app của mọi người sẽ hiện dòng “Quản trò đã mở màn công bố lúc…”. Sau đó không rút thiệp lại được nữa.
        </span>
      </div>
      {error && <div className="err" role="alert">{error}</div>}
      <button
        className="btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await startRevealAction()
            if (r?.error) setError(r.error)
            else router.refresh()
          })
        }
      >
        Mở màn công bố
      </button>
      <a className="btn-ghost" href="/quan-tro" style={{ textAlign: 'center' }}>Về bảng quản trò</a>
    </main>
  )
}
