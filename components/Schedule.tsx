import type { Phase } from '@/lib/views'

const STEPS = (budget: string) => [
  { t: '1. Tham gia, viết thiệp', d: 'Nhận nickname, ghi 3 món quà mong muốn' },
  { t: '2. Rút thăm, mua quà', d: `Nhận 1 thiệp bí mật, mua 1 trong 3 món (hoặc hơn), quà ${budget}` },
  { t: '3. Chia quà, công bố', d: 'Mang quà tới, quản trò lật từng thiệp xem ai là ai' },
]

const INDEX: Record<Phase, number> = { join: 0, drawn: 1, revealed: 2 }

export function Schedule({ phase, budget }: { phase: Phase; budget: string }) {
  const cur = INDEX[phase]
  return (
    <ol className="schedule" aria-label="Lịch trình">
      {STEPS(budget).map((s, i) => {
        const cls = i < cur ? 'done' : i === cur ? 'now' : ''
        const st = i < cur ? 'Đã xong' : i === cur ? 'Đang diễn ra' : i === cur + 1 ? 'Tiếp theo' : 'Cuối cùng'
        return (
          <li key={i} className={cls} aria-current={i === cur ? 'step' : undefined}>
            <span className="st">{st}</span>
            <span className="tt">{s.t}</span>
            <span className="ds">{s.d}</span>
          </li>
        )
      })}
    </ol>
  )
}

export const PHASE_LABEL: Record<Phase, string> = {
  join: 'Giai đoạn 1 · Tham gia và gửi thiệp',
  drawn: 'Giai đoạn 2 · Rút thăm',
  revealed: 'Giai đoạn 3 · Công bố',
}
