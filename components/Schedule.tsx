import type { Phase } from '@/lib/views'

const STEPS = (budget: string) => [
  {
    icon: '🎄',
    t: 'Viết thiệp điều ước',
    d: 'Nhận nickname bí mật, ghi 3 điều ước vào thiệp rồi treo lên cây thông.',
  },
  {
    icon: '🎁',
    when: 'Thứ Ba, 15/12',
    t: 'Rút thăm, đi mua quà',
    d: `Mỗi người nhận 1 thiệp bí mật. Mua 1, 2 hay cả 3 món tuỳ bạn, quà ${budget}.`,
  },
  {
    icon: '🎅',
    when: 'Thứ Sáu, 25/12 · Giáng sinh',
    t: 'Tặng quà, lật thiệp',
    d: 'Mọi người mang quà tới, cùng lật thiệp xem ai tặng ai.',
  },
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
            <span className="ic" aria-hidden>{s.icon}</span>
            <span className="st">{st}</span>
            <span className="tt">{i + 1}. {s.t}</span>
            {s.when && <span className="when">{s.when}</span>}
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
