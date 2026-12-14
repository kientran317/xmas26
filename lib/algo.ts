// Các thuật toán thuần: nickname, vị trí trên cây, rút thiệp, thứ tự công bố.
// Mọi hàm nhận một nguồn ngẫu nhiên `rng(n)` trả số nguyên trong [0, n),
// mặc định là nguồn ngẫu nhiên mật mã của Node.

import { randomInt } from 'node:crypto'

export type Rng = (n: number) => number
export const cryptoRng: Rng = (n) => randomInt(n)

export const ADJECTIVES = [
  'Giggly', 'Sunburnt', 'Grumpy', 'Sleepy', 'Chatty', 'Sneaky', 'Sleepless', 'Lonely',
  'Hungry', 'Lazy', 'Cozy', 'Forgetful', 'Nosy', 'Shivering', 'Fancy', 'Wandering',
] as const

export const CHARACTERS = [
  'Reindeer', 'Snowman', 'Gingerbread', 'Santa', 'Candy Cane', 'Elf', 'Jingle Bell', 'Stocking',
  'Star', 'Pine Tree', 'Snow Owl', 'Polar Bear', 'Gift Box', 'Snowflake', 'Robin', 'Nutcracker',
] as const

/** Bốc một nickname chưa ai dùng. Trả null khi kho đã hết. */
export function pickNickname(taken: Iterable<string>, rng: Rng = cryptoRng): string | null {
  const used = new Set(taken)
  const free: string[] = []
  for (const a of ADJECTIVES) for (const c of CHARACTERS) {
    const n = `${a} ${c}`
    if (!used.has(n)) free.push(n)
  }
  if (free.length === 0) return null
  return free[rng(free.length)]
}

/** Tách nickname thành hai dòng: tính từ ở trên, nhân vật ở dưới. */
export function splitNickname(nickname: string): [string, string] {
  const i = nickname.indexOf(' ')
  return i < 0 ? [nickname, ''] : [nickname.slice(0, i), nickname.slice(i + 1)]
}

/** Sức chứa của r hàng đầu tiên: hàng 1 có 1 ô, hàng 2 có 2 ô... */
export const capacity = (rows: number) => (rows * (rows + 1)) / 2

/**
 * Chọn một ô trống ngẫu nhiên trong các hàng đang có.
 * Khi mọi ô đã đầy thì cây mọc thêm một hàng.
 */
export function pickSlot(taken: Iterable<number>, rng: Rng = cryptoRng): number {
  const used = new Set(taken)
  let rows = 1
  while (capacity(rows) <= used.size) rows++
  const free: number[] = []
  for (;;) {
    for (let s = 0; s < capacity(rows); s++) if (!used.has(s)) free.push(s)
    if (free.length > 0) break
    rows++
  }
  return free[rng(free.length)]
}

/** Xếp các thiệp (đã sắp theo slot) thành hàng 1, 2, 3... không để ô trống. */
export function packRows<T>(items: T[]): T[][] {
  const rows: T[][] = []
  let i = 0
  let len = 1
  while (i < items.length) {
    rows.push(items.slice(i, i + len))
    i += len
    len++
  }
  return rows
}

export function shuffle<T>(items: readonly T[], rng: Rng = cryptoRng): T[] {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Rút thiệp: xáo danh sách rồi nối thành một vòng duy nhất.
 * Người thứ i tặng người thứ i+1, người cuối tặng người đầu.
 * Trả về Map người tặng -> người nhận.
 */
export function drawRing(ids: readonly string[], rng: Rng = cryptoRng): Map<string, string> {
  if (ids.length < 3) throw new Error('Cần tối thiểu 3 người để rút thiệp')
  if (new Set(ids).size !== ids.length) throw new Error('Danh sách người chơi bị trùng')
  const order = shuffle(ids, rng)
  const ring = new Map<string, string>()
  order.forEach((id, i) => ring.set(id, order[(i + 1) % order.length]))
  return ring
}

/**
 * True nếu thứ tự `order` đi đúng theo vòng tặng quà: thiệp sau là người nhận của thiệp trước.
 * Từ 4 người trở lên, đi ngược vòng cũng tính là trùng. (Với 3 người, mọi thứ tự đều xuôi
 * hoặc ngược vòng, nên chỉ chặn chiều xuôi.)
 */
export function followsRing(order: readonly string[], ring: ReadonlyMap<string, string>): boolean {
  if (order.length < 2) return true
  const forward = order.every((id, i) => i === order.length - 1 || ring.get(id) === order[i + 1])
  if (forward) return true
  if (order.length < 4) return false
  return order.every((id, i) => i === order.length - 1 || ring.get(order[i + 1]) === id)
}

/** Thứ tự lật thiệp khi công bố: xáo độc lập, không trùng thứ tự vòng tặng. */
export function makeRevealOrder(
  ids: readonly string[],
  ring: ReadonlyMap<string, string>,
  rng: Rng = cryptoRng,
): string[] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const order = shuffle(ids, rng)
    if (ids.length < 3 || !followsRing(order, ring)) return order
  }
  // Gần như không thể tới đây: đổi chỗ thiệp đầu với một thiệp khác tới khi phá được thứ tự vòng.
  const order = shuffle(ids, rng)
  for (let i = 1; i < order.length; i++) {
    const c = order.slice()
    ;[c[0], c[i]] = [c[i], c[0]]
    if (!followsRing(c, ring)) return c
  }
  return order
}

/**
 * Gỡ một người sau khi đã rút thiệp: người đang tặng cho họ nhận người họ đang tặng.
 * Trả về vòng mới (không chứa người bị gỡ).
 */
export function removeFromRing(ring: ReadonlyMap<string, string>, removed: string): Map<string, string> {
  const next = new Map(ring)
  const theirRecipient = next.get(removed)
  if (theirRecipient === undefined) throw new Error('Người này không có trong vòng tặng')
  const giver = [...next.entries()].find(([, r]) => r === removed)?.[0]
  next.delete(removed)
  if (giver !== undefined) next.set(giver, theirRecipient)
  return next
}

/** Kiểm tra một vòng tặng hợp lệ: mỗi người tặng đúng một, nhận đúng một, một vòng duy nhất. */
export function isSingleRing(ring: ReadonlyMap<string, string>): boolean {
  const ids = [...ring.keys()]
  if (ids.length < 3) return false
  const recipients = new Set(ring.values())
  if (recipients.size !== ids.length || ids.some((id) => !recipients.has(id))) return false
  let cur = ids[0]
  for (let i = 0; i < ids.length; i++) {
    const next = ring.get(cur)
    if (next === undefined || next === cur) return false
    cur = next
    if (cur === ids[0] && i < ids.length - 1) return false
  }
  return cur === ids[0]
}
