'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { startRevealAction } from '@/app/actions'

// Màn công bố là chỗ duy nhất quản trò thấy tên thật đi kèm nickname trước khi công bố.
// Vì vậy phải bấm mở, và mốc mở hiện trên app của mọi người.
export function StartReveal({ notOpened = 0 }: { notOpened?: number }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string>()
  return (
    <main className="screen" style={{ justifyContent: 'center', gap: 16 }}>
      <div className="info">
        <strong>Bắt đầu tặng quà?</strong>
        <span className="muted-d">
          Cả team cùng lật từng thiệp trên màn hình chung để biết ai đứng sau mỗi nickname, nên chỉ bắt đầu khi mọi người đã tập trung đủ.
        </span>
        <span className="muted-d">
          Khi bắt đầu, app của mọi người sẽ hiện dòng “Buổi tặng quà đã bắt đầu lúc…”. Sau đó không rút thiệp lại được nữa.
        </span>
      </div>
      {notOpened > 0 && (
        <div className="warn" role="note">
          Còn {notOpened} người chưa rút thiệp. Nhắc họ mở app rút thiệp trước khi bắt đầu nhé.
        </div>
      )}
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
        Bắt đầu tặng quà
      </button>
      <a className="btn-ghost" href="/quan-tro" style={{ textAlign: 'center' }}>Về bảng quản trò</a>
    </main>
  )
}
