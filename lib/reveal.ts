// Buổi lật thiệp ở Vòng 3. Hai cách lật dùng lẫn nhau được:
// - nối vòng: bấm nút chính, Santa vừa lộ là người nhận kế tiếp;
// - tự chọn: quản trò bấm vào một nickname để lật đúng thiệp đó.
// Máy chủ ghi lại từng việc theo thứ tự (game.reveal_log), rồi dựng lại trạng thái từ đó.
//   open:<id>  mở thiệp, chưa biết tên chủ
//   chain:<id> mở thiệp của Santa vừa lộ, nên tên chủ đã biết
//   name:<id>  lật tên     santa:<id>  lật Santa     end  màn kết

import type { GameRow, PlayerRow } from './views'

/** 0: chưa lật tên, 1: đã có tên, 2: đã có Santa. */
export type Part = 0 | 1 | 2

export interface Progress {
  /** Thiệp đã mở và đã lật tới đâu, xếp theo lần mở gần nhất: thiệp cuối là thiệp đang lật. */
  parts: Map<string, Part>
  current: string | null
  ended: boolean
}

const giverMap = (players: PlayerRow[]) =>
  new Map(players.filter((p) => p.recipient_id).map((p) => [p.recipient_id as string, p]))

/** Cả vòng, từ người nhận tới người tặng. Bắt đầu từ người đầu của reveal_order. */
export function revealRing(game: GameRow, players: PlayerRow[]): PlayerRow[] {
  const giverOf = giverMap(players)
  const ring: PlayerRow[] = []
  for (let p = players.find((x) => x.id === game.reveal_order[0]); p && !ring.includes(p); p = giverOf.get(p.id))
    ring.push(p)
  return ring
}

export function replay(log: string[]): Progress {
  const parts = new Map<string, Part>()
  let current: string | null = null
  let ended = false
  for (const e of log) {
    if (e === 'end') {
      ended = true
      continue
    }
    const at = e.indexOf(':')
    const kind = e.slice(0, at)
    const id = e.slice(at + 1)
    if (kind === 'open' || kind === 'chain') {
      const was = parts.get(id) ?? 0
      parts.delete(id)
      parts.set(id, kind === 'chain' && was < 1 ? 1 : was)
      current = id
    } else parts.set(id, kind === 'name' ? 1 : 2)
  }
  return { parts, current, ended }
}

/** Việc kế tiếp khi bấm nút chính; null nếu đã ở màn kết. */
export function nextEvent(game: GameRow, players: PlayerRow[]): string | null {
  const { parts, current, ended } = replay(game.reveal_log ?? [])
  if (ended) return null
  if (!current) return `open:${game.reveal_order[0]}`
  const part = parts.get(current)
  if (part === 0) return `name:${current}`
  if (part === 1) return `santa:${current}`
  // Đi tiếp theo vòng, bỏ qua thiệp đã lật xong. Ai gặp trên đường đi cũng đã lộ là Santa của người trước.
  const giverOf = giverMap(players)
  for (let p = giverOf.get(current); p && p.id !== current; p = giverOf.get(p.id))
    if (parts.get(p.id) !== 2) return `chain:${p.id}`
  return 'end'
}

/** Quản trò bấm vào một nickname; null nếu không có gì để làm (thiệp đã lật xong hoặc đang mở). */
export function pickEvent(game: GameRow, players: PlayerRow[], nickname: string): string | null {
  const { parts, current, ended } = replay(game.reveal_log ?? [])
  const p = players.find((x) => x.nickname === nickname)
  if (!p || ended || p.id === current || parts.get(p.id) === 2) return null
  return `open:${p.id}`
}
