'use client'

import { useState } from 'react'
import { CardSheet } from './CardSheet'

/** Dòng "Nickname của bạn" ở trang Thiệp bạn tặng: bấm vào xem thiệp của mình (đã khoá, chỉ xem). */
export function MyCardLink({ nickname, wishes, note }: { nickname: string; wishes: string[]; note: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="mynick" onClick={() => setOpen(true)}>
        <span>Nickname của bạn: <b>{nickname}</b></span>
        <span>Xem thiệp ›</span>
      </button>
      {open && (
        <CardSheet
          title={nickname}
          kicker="Thiệp của bạn"
          wishes={wishes}
          note={note}
          onClose={() => setOpen(false)}
          footer="Thiệp đã khoá sau khi rút thiệp, không sửa được nữa."
        />
      )}
    </>
  )
}
