'use client'

import { useActionState } from 'react'
import { saveCardAction, type ActionState } from '@/app/actions'
import { Alert } from './icons'

const LABELS = ['Món quà thứ nhất', 'Món quà thứ hai', 'Món quà thứ ba']
const PLACEHOLDERS = ['Ví dụ: cacao hoặc trà ngon', 'Ví dụ: sổ tay bìa cứng', 'Hoặc một chủ đề, ví dụ: đồ dùng bàn làm việc']

export function CardForm({
  wishes,
  note,
  locked,
  hung,
  cardRemoved,
}: {
  wishes: string[]
  note: string
  locked: boolean
  hung: boolean
  cardRemoved: boolean
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveCardAction, undefined)
  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
      {cardRemoved && !locked && (
        <div className="warn" role="alert" style={{ background: 'var(--berry-100)' }}>
          <Alert />
          <span>Quản trò đã gỡ thiệp cũ của bạn. Viết lại thiệp mới nhé.</span>
        </div>
      )}
      <div className="paper pin card-form">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <h2>3 món quà mình mong được nhận</h2>
          <div className="muted">Ghi đủ 3 món. Người tặng sẽ chọn 1 món, hoặc nhiều hơn nếu ngân sách cho phép, nên món nào cũng nên là món bạn thật sự thích. Chưa chắc thì ghi chung một chủ đề cũng được.</div>
          {[0, 1, 2].map((i) => (
            <div className="line-row" key={i}>
              <span className="num" aria-hidden>{i + 1}</span>
              <input
                className="line"
                name={`w${i + 1}`}
                aria-label={LABELS[i]}
                defaultValue={wishes[i] ?? ''}
                placeholder={PLACEHOLDERS[i]}
                maxLength={60}
                required
                disabled={locked}
              />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <h3>Lưu ý cho người tặng <small>· không bắt buộc</small></h3>
          <input
            className="line"
            name="note"
            aria-label="Lưu ý cho người tặng"
            defaultValue={note}
            placeholder="Ví dụ: màu yêu thích, cỡ áo"
            maxLength={80}
            disabled={locked}
          />
        </div>
        <div className="warn">
          <Alert />
          <span>Đừng ghi chi tiết dễ lộ bạn là ai, cho mọi người bất ngờ nhé.</span>
        </div>
      </div>
      {state?.error && <div className="err" role="alert">{state.error}</div>}
      <p className="muted-d">
        {locked
          ? 'Quản trò đã rút thăm nên thiệp đã khoá, không sửa được nữa.'
          : 'Thiệp hiện ngay trên cây dưới nickname của bạn, cả team đọc được. Bạn sửa được tới khi quản trò rút thăm.'}
      </p>
      {locked ? (
        <a className="btn" href="/la-tham" style={{ marginTop: 'auto' }}>Mở lá thăm</a>
      ) : (
        <button className="btn" type="submit" disabled={pending} style={{ marginTop: 'auto' }}>
          {pending ? 'Đang treo...' : hung ? 'Lưu thiệp' : 'Treo lên cây'}
        </button>
      )}
    </form>
  )
}
