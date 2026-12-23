// Nghiệp vụ của cuộc chơi. Mỗi hành động kiểm tra phase ở máy chủ trước khi ghi.
// Việc kiểm tra "ai được gọi" (người chơi hay quản trò) nằm ở app/actions.ts.

import { randomUUID } from 'node:crypto'
import type { Db, Queryable } from './db'
import {
  cryptoRng,
  makeRevealOrder,
  pickNickname,
  pickSlot,
  removeFromRing,
  shuffle,
  type Rng,
} from './algo'
import { drawRingByTaste, tastesOf } from './taste'
import { nextEvent, pickEvent } from './reveal'
import { DECOY_PREFIX, isDecoy, type GameRow, type Phase, type PlayerRow } from './views'

export class GameError extends Error {}

export const LIMITS = { name: 40, wish: 60, note: 80, gameName: 60, budget: 40 }
export const MIN_PLAYERS = 3

export async function loadGame(q: Queryable, lock = false): Promise<GameRow> {
  const rows = await q.query<GameRow>(
    `select name, budget, phase, reveal_order, reveal_started_at, reveal_log, admin_sub from game where id = 1${lock ? ' for update' : ''}`,
  )
  if (!rows[0]) throw new Error('Thiếu dòng game')
  return rows[0]
}

export async function loadPlayers(q: Queryable): Promise<PlayerRow[]> {
  return q.query<PlayerRow>(
    `select id, google_sub, real_name, nickname, slot, wishes, note, card_hung_at, card_removed,
            recipient_id, gift_ready, drawn_at, assignment_changed
       from players order by created_at, id`,
  )
}

export async function loadState(db: Db) {
  return db.tx(async (q) => ({ game: await loadGame(q), players: await loadPlayers(q) }))
}

export async function findPlayer(q: Queryable, sub: string): Promise<PlayerRow | null> {
  const rows = await q.query<PlayerRow>(
    `select id, google_sub, real_name, nickname, slot, wishes, note, card_hung_at, card_removed,
            recipient_id, gift_ready, drawn_at, assignment_changed
       from players where google_sub = $1`,
    [sub],
  )
  return rows[0] ?? null
}

function clean(s: unknown): string {
  return typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : ''
}

function requirePhase(game: GameRow, ...phases: Phase[]) {
  if (!phases.includes(game.phase)) {
    const msg: Record<Phase, string> = {
      join: 'Cuộc chơi chưa rút thiệp.',
      drawn: 'Quản trò đã rút thiệp, thiệp đã khoá.',
      revealed: 'Đã hiện tên cho cả team, không đổi được nữa.',
    }
    throw new GameError(msg[game.phase])
  }
}

// ---------- Thiệp mẫu ----------
// Vài thiệp treo sẵn để cây không trống, cho người đầu tiên đỡ ngại. Thiệp mẫu không phải người chơi:
// không tính vào điều kiện rút thiệp, và bị xoá hẳn ngay lúc rút thiệp nên không bao giờ vào vòng tặng quà.

export { DECOY_PREFIX, isDecoy }

// Viết như người thật điền, món nào cũng trong khoảng 300.000 đến 500.000 đ,
// và không có chi tiết nào gợi tới một người cụ thể trong team.
const DECOY_CARDS: { wishes: string[]; note: string }[] = [
  {
    wishes: ['Bình giữ nhiệt Lock&Lock 500ml màu be', 'Sổ tay bìa da A5 kẻ chấm', 'Nến thơm mùi gỗ đàn hương'],
    note: 'Mình thích đồ tông màu trung tính',
  },
  {
    wishes: ['Tai nghe bluetooth nhét tai loại cơ bản', 'Hộp bánh quy bơ Danisa loại to', 'Sách Thói quen nguyên tử'],
    note: 'Gì cũng được, miễn đừng là cốc nữa nha 😆',
  },
  {
    wishes: ['Gối kê cổ chữ U êm êm', 'Đèn ngủ cảm ứng hình đám mây', 'Set trà gừng mật ong'],
    note: 'Mình hay ngủ trưa ở văn phòng',
  },
  {
    wishes: ['Khăn len quàng cổ màu đỏ đô', 'Ly sứ có nắp kèm muỗng', 'Móc khoá len handmade'],
    note: '',
  },
  {
    wishes: ['Chậu cây để bàn dễ sống (sen đá, xương rồng)', 'Lót chuột có đệm kê tay', 'Hộp socola Hàn Quốc'],
    note: 'Bàn làm việc của mình hơi trống',
  },
]

export async function addDecoys(db: Db, n = 3, rng: Rng = cryptoRng) {
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new GameError('Mỗi lần thêm từ 1 tới 5 thiệp mẫu.')
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'join')
    const players = await loadPlayers(q)
    const nicks = players.map((p) => p.nickname)
    const slots = players.map((p) => p.slot)
    const usedSets = new Set(players.filter(isDecoy).map((p) => (p.wishes ?? []).join('|')))
    const pool = DECOY_CARDS.filter((c) => !usedSets.has(c.wishes.join('|')))
    const shuffled = shuffle(pool, rng)
    if (shuffled.length < n) throw new GameError('Đã dùng hết thiệp mẫu có sẵn.')
    const startNo = players.filter(isDecoy).length
    for (let i = 0; i < n; i++) {
      const nickname = pickNickname(nicks, rng)
      if (!nickname) throw new GameError('Hết nickname để gán.')
      const slot = pickSlot(slots, rng)
      nicks.push(nickname)
      slots.push(slot)
      const card = shuffled[i]
      await q.query(
        `insert into players (id, google_sub, real_name, nickname, slot, wishes, note, card_hung_at)
         values ($1, $2, $3, $4, $5, $6, $7, now())`,
        [randomUUID(), DECOY_PREFIX + randomUUID(), `Thiệp mẫu ${startNo + i + 1}`, nickname, slot, card.wishes, card.note || null],
      )
    }
  })
}

export async function removeDecoys(db: Db) {
  await db.tx(async (q) => {
    await q.query(`delete from players where google_sub like $1`, [DECOY_PREFIX + '%'])
  })
}

// ---------- Người chơi ----------

export async function joinGame(db: Db, sub: string, rawName: unknown, rng: Rng = cryptoRng) {
  const name = clean(rawName)
  if (!name) throw new GameError('Bạn nhập tên trước nhé.')
  if (name.length > LIMITS.name) throw new GameError(`Tên dài tối đa ${LIMITS.name} ký tự.`)
  return db.tx(async (q) => {
    const game = await loadGame(q, true)
    const existing = await findPlayer(q, sub)
    if (existing) return existing
    requirePhase(game, 'join')
    const players = await loadPlayers(q)
    const nickname = pickNickname(
      players.map((p) => p.nickname),
      rng,
    )
    if (!nickname) throw new GameError('Hết nickname để gán. Báo quản trò nhé.')
    const slot = pickSlot(
      players.map((p) => p.slot),
      rng,
    )
    const rows = await q.query<PlayerRow>(
      `insert into players (id, google_sub, real_name, nickname, slot)
       values ($1, $2, $3, $4, $5)
       returning id, google_sub, real_name, nickname, slot, wishes, note, card_hung_at,
                 card_removed, recipient_id, gift_ready`,
      [randomUUID(), sub, name, nickname, slot],
    )
    return rows[0]
  })
}

export function validateCard(rawWishes: unknown[], rawNote: unknown) {
  const wishes = rawWishes.map(clean)
  if (wishes.length !== 3 || wishes.some((w) => !w))
    throw new GameError('Ghi đủ 3 món quà nhé. Chưa chắc thì ghi chung một chủ đề cũng được.')
  if (wishes.some((w) => w.length > LIMITS.wish))
    throw new GameError(`Mỗi món quà ghi tối đa ${LIMITS.wish} ký tự.`)
  const note = clean(rawNote)
  if (note.length > LIMITS.note)
    throw new GameError(`Lưu ý cho người tặng tối đa ${LIMITS.note} ký tự.`)
  return { wishes, note }
}

export async function saveCard(db: Db, sub: string, rawWishes: unknown[], rawNote: unknown) {
  const { wishes, note } = validateCard(rawWishes, rawNote)
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    const me = await findPlayer(q, sub)
    if (!me) throw new GameError('Bạn chưa tham gia cuộc chơi.')
    requirePhase(game, 'join')
    await q.query(
      `update players
          set wishes = $2, note = $3, card_removed = false,
              card_hung_at = coalesce(card_hung_at, now())
        where id = $1`,
      [me.id, wishes, note || null],
    )
  })
}

export async function markGiftReady(db: Db, sub: string, ready = true) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    const me = await findPlayer(q, sub)
    if (!me) throw new GameError('Bạn chưa tham gia cuộc chơi.')
    if (game.phase === 'join') throw new GameError('Cuộc chơi chưa rút thiệp.')
    if (ready && game.phase === 'drawn' && !me.drawn_at)
      throw new GameError('Bạn cần mở thiệp mình tặng trước, ở trang chủ.')
    await q.query('update players set gift_ready = $2 where id = $1', [me.id, ready])
  })
}

export interface DrawnCard {
  slot: number
  nickname: string
  wishes: string[]
  note: string
}

/**
 * Người chơi tự mở thiệp mình tặng (màn đèn chạy ở Vòng 2). Kết quả đã chia sẵn lúc quản trò rút thiệp;
 * hàm này chỉ ghi nhận "đã rút" và trả thiệp được chia. Gọi lại thì trả đúng thiệp đó, không đổi gì.
 */
export async function drawMyCard(db: Db, sub: string): Promise<DrawnCard> {
  return db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'drawn')
    const me = await findPlayer(q, sub)
    if (!me) throw new GameError('Bạn chưa tham gia cuộc chơi.')
    if (!me.recipient_id) throw new GameError('Bạn chưa được chia thiệp. Báo quản trò nhé.')
    const rows = await q.query<PlayerRow>(
      'select slot, nickname, wishes, note from players where id = $1',
      [me.recipient_id],
    )
    const r = rows[0]
    if (!r) throw new GameError('Không tìm thấy thiệp được chia. Báo quản trò nhé.')
    await q.query(
      'update players set drawn_at = coalesce(drawn_at, now()), assignment_changed = false where id = $1',
      [me.id],
    )
    return { slot: r.slot, nickname: r.nickname, wishes: [...(r.wishes ?? [])], note: r.note ?? '' }
  })
}

// ---------- Quản trò ----------

export async function updateSettings(db: Db, rawName: unknown, rawBudget: unknown) {
  const name = clean(rawName)
  const budget = clean(rawBudget)
  if (!name || !budget) throw new GameError('Điền đủ tên cuộc chơi và ngân sách.')
  if (name.length > LIMITS.gameName || budget.length > LIMITS.budget)
    throw new GameError('Tên cuộc chơi hoặc ngân sách quá dài.')
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'join', 'drawn')
    await q.query('update game set name = $1, budget = $2 where id = 1', [name, budget])
  })
}

/** Lý do chưa rút thiệp được, hoặc null nếu đã sẵn sàng. */
export function drawBlocker(allPlayers: PlayerRow[]): string | null {
  const players = allPlayers.filter((p) => !isDecoy(p))
  const missing = players.filter((p) => !p.card_hung_at || !p.wishes).length
  if (missing > 0) return `Rút thiệp, còn thiếu ${missing} thiệp`
  if (players.length < MIN_PLAYERS)
    return `Rút thiệp, cần thêm ${MIN_PLAYERS - players.length} người (tối thiểu ${MIN_PLAYERS})`
  return null
}

export async function draw(db: Db, rng: Rng = cryptoRng) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'join')
    const blocker = drawBlocker(await loadPlayers(q))
    if (blocker) throw new GameError(blocker)
    // Gỡ hết thiệp mẫu trước khi rút: chỉ người chơi thật vào vòng tặng quà.
    await q.query(`delete from players where google_sub like $1`, [DECOY_PREFIX + '%'])
    const players = await loadPlayers(q)
    const ids = players.map((p) => p.id)
    // Ưu tiên người tặng cùng gu với người nhận (đọc từ thiệp); vẫn ngẫu nhiên, không ai xem được.
    const tastes = new Map(players.map((p) => [p.id, tastesOf(p.wishes ?? [], p.note ?? '')]))
    const ring = drawRingByTaste(ids, tastes, rng)
    const order = makeRevealOrder(ids, ring, rng)
    for (const [giver, recipient] of ring) {
      await q.query('update players set recipient_id = $2, gift_ready = false where id = $1', [
        giver,
        recipient,
      ])
    }
    await q.query(`update game set phase = 'drawn', reveal_order = $1 where id = 1`, [order])
  })
}

export async function redraw(db: Db) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'drawn')
    if (game.reveal_started_at)
      throw new GameError('Đã bắt đầu tặng quà nên không rút lại được nữa.')
    await q.query(
      'update players set recipient_id = null, gift_ready = false, drawn_at = null, assignment_changed = false',
    )
    await q.query(`update game set phase = 'join', reveal_order = '{}', reveal_started_at = null, reveal_log = '{}' where id = 1`)
  })
}

/**
 * Ghi nhớ tài khoản Google (sub) của quản trò sau khi đã xác minh email ở trang quản trò,
 * để lần sau, khi đăng nhập như người chơi (chỉ openid, không có email), app vẫn nhận ra
 * và chỉ hiện lối vào trang quản trò cho đúng người đó.
 */
export async function rememberAdmin(db: Db, sub: string) {
  await db.tx(async (q) => {
    await q.query('update game set admin_sub = $1 where id = 1', [sub])
  })
}

/**
 * Mở màn công bố. Đây là lối duy nhất để quản trò thấy tên thật đi kèm nickname trước khi công bố,
 * nên mốc này được ghi lại và hiện trên app của mọi người; sau đó không rút lại được nữa.
 */
export async function startReveal(db: Db) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'drawn', 'revealed')
    if (game.reveal_started_at) return
    // Mở sẵn thiệp đầu vòng; quản trò vẫn chọn được thiệp khác ngay.
    await q.query(
      `update game set reveal_started_at = now(), reveal_log = array['open:' || reveal_order[1]] where id = 1`,
    )
  })
}

/**
 * Lật tiếp trên màn chiếu: nối vòng, hoặc mở thiệp quản trò chọn (`pick` là nickname).
 * `from` là số việc trình duyệt đã thấy: bấm đúp hay mở hai tab thì chỉ lượt đầu có tác dụng.
 */
export async function advanceReveal(db: Db, from: number, pick?: string) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'drawn')
    if (!game.reveal_started_at) throw new GameError('Chưa bắt đầu tặng quà.')
    if ((game.reveal_log ?? []).length !== from) return
    const players = await loadPlayers(q)
    const event = pick === undefined ? nextEvent(game, players) : pickEvent(game, players, pick)
    if (event) await q.query('update game set reveal_log = array_append(reveal_log, $1) where id = 1', [event])
  })
}

/**
 * Đặt lại màn tặng quà về lúc chưa bắt đầu (lỡ bấm nhầm). Kết quả rút thiệp và ai đã gói quà giữ nguyên.
 * Xáo lại thứ tự để lần sau mở đầu bằng thiệp khác. Đã hiện tên cho cả team thì không đặt lại được.
 */
export async function resetReveal(db: Db, rng: Rng = cryptoRng) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'drawn')
    const [first, ...rest] = game.reveal_order
    const order = first ? [...shuffle(rest, rng), first] : []
    await q.query(
      `update game set reveal_started_at = null, reveal_log = '{}', reveal_order = $1 where id = 1`,
      [order],
    )
  })
}

export async function reveal(db: Db) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'drawn')
    await q.query(`update game set phase = 'revealed' where id = 1`)
  })
}

export async function removePlayer(db: Db, playerId: string) {
  await removeWhere(db, (p) => p.id === playerId)
}

/** Gỡ người chơi theo vị trí thiệp (slot): quản trò chỉ thấy nickname, không thấy tên thật. */
export async function removePlayerAtSlot(db: Db, slot: number) {
  await removeWhere(db, (p) => p.slot === slot)
}

async function removeWhere(db: Db, match: (p: PlayerRow) => boolean) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'join', 'drawn')
    if (game.reveal_started_at) throw new GameError('Đã bắt đầu tặng quà nên không gỡ người chơi được nữa.')
    const players = await loadPlayers(q)
    const target = players.find(match)
    if (!target) throw new GameError('Không tìm thấy người chơi này.')
    const playerId = target.id
    if (game.phase === 'drawn') {
      if (players.length - 1 < MIN_PLAYERS)
        throw new GameError(
          `Sau khi gỡ phải còn tối thiểu ${MIN_PLAYERS} người. Hãy bấm Rút lại từ đầu.`,
        )
      const ring = new Map(players.map((p) => [p.id, p.recipient_id as string]))
      const next = removeFromRing(ring, playerId)
      const giver = players.find((p) => p.recipient_id === playerId)
      if (giver) {
        // Người tặng được chia thiệp khác: phải mở lại thiệp mới và mua quà khác.
        await q.query(
          `update players set recipient_id = $2, gift_ready = false,
                  assignment_changed = (drawn_at is not null), drawn_at = null
            where id = $1`,
          [giver.id, next.get(giver.id)],
        )
      }
      await q.query('update game set reveal_order = array_remove(reveal_order, $1) where id = 1', [
        playerId,
      ])
    }
    await q.query('delete from players where id = $1', [playerId])
  })
}

/** Gỡ thiệp theo slot trên cây: quản trò chỉ biết thiệp, không biết ai viết. */
export async function removeCard(db: Db, slot: number) {
  await db.tx(async (q) => {
    const game = await loadGame(q, true)
    requirePhase(game, 'join')
    const rows = await q.query(
      `update players set wishes = null, note = null, card_hung_at = null, card_removed = true
        where slot = $1 and card_hung_at is not null returning id`,
      [slot],
    )
    if (rows.length === 0) throw new GameError('Không tìm thấy thiệp này.')
  })
}
