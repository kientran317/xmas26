// Quyền xem: máy chủ chỉ trả cho mỗi người phần họ được xem.
// Mỗi hàm ở đây nhận dữ liệu đầy đủ từ cơ sở dữ liệu và cắt ra đúng phần được phép.
// Bảng quyền xem nằm ở docs/ban-giao.md, mục "Quyền xem do máy chủ quyết định".

import { replay, revealRing } from './reveal'

export type Phase = 'join' | 'drawn' | 'revealed'

export interface GameRow {
  name: string
  budget: string
  phase: Phase
  reveal_order: string[]
  /** Lúc quản trò mở màn công bố; null nếu chưa mở. */
  reveal_started_at?: Date | string | null
  /** Những gì đã lật trong buổi tặng quà, theo thứ tự; xem lib/reveal.ts. Không bao giờ trả ra ngoài. */
  reveal_log?: string[]
  /** google_sub của quản trò, ghi khi quản trò đăng nhập trang quản trò. Không bao giờ trả ra ngoài. */
  admin_sub?: string | null
}

export interface PlayerRow {
  id: string
  google_sub: string
  real_name: string
  nickname: string
  slot: number
  wishes: string[] | null
  note: string | null
  card_hung_at: Date | string | null
  card_removed: boolean
  recipient_id: string | null
  gift_ready: boolean
  /** Lúc người chơi tự mở thiệp mình tặng ở Vòng 2 (màn đèn chạy); null nếu chưa mở. */
  drawn_at?: Date | string | null
  /** Thiệp được chia vừa đổi vì có người rút lui; người chơi cần mở lại. */
  assignment_changed?: boolean
}

/** Người xem: khách chưa đăng nhập, hoặc người đã đăng nhập Google (có thể chưa tham gia). */
export type Viewer = { kind: 'guest' } | { kind: 'user'; sub: string; admin?: boolean }

export interface TreeCard {
  slot: number
  nickname: string
  /** Chỉ có khi người xem đã đăng nhập. */
  wishes?: string[]
  note?: string
  /** Chỉ có sau khi công bố. */
  realName?: string
  /** Tên thật của người tặng. Chỉ có sau khi công bố, và chỉ trả cho người chơi và quản trò. */
  santa?: string
  /** Thiệp của chính người xem. */
  mine?: boolean
  /** Thiệp người xem được gán để tặng (chỉ người đó thấy, và chỉ sau khi đã mở thiệp). */
  assigned?: boolean
}

/** Số đếm Vòng 2, ai cũng thấy: chỉ là con số, không gắn với thiệp nào. Chỉ tính người chơi thật. */
export interface Round2Counts {
  total: number
  drawn: number
  ready: number
}

export interface PubGame {
  name: string
  budget: string
  phase: Phase
  /** Lúc quản trò mở màn công bố (ISO); ai cũng thấy, để biết quản trò không xem trước. */
  revealStartedAt: string | null
}

export interface TreeView {
  game: PubGame
  signedIn: boolean
  /** Số thiệp đã treo, không kèm tổng số người. */
  count: number
  cards: TreeCard[]
  /** Danh sách tên thật theo bảng chữ cái, không kèm nickname. Chỉ người đã đăng nhập, từ khi rút thiệp. */
  names: string[] | null
  me: {
    nickname: string
    hung: boolean
    cardRemoved: boolean
    giftReady: boolean
    /** Đã mở thiệp mình tặng (Vòng 2). */
    drawn: boolean
    /** Thiệp được chia vừa đổi, cần mở lại. */
    assignmentChanged: boolean
  } | null
  /** Từ khi rút thiệp (null ở giai đoạn 1). */
  round2: Round2Counts | null
  /** Chỉ có (true) khi người xem là quản trò: lối vào trang quản trò ẩn với mọi người khác. */
  adminLink?: true
}

export interface MyCardView {
  game: PubGame
  realName: string
  nickname: string
  wishes: string[]
  note: string
  hung: boolean
  cardRemoved: boolean
}

export interface AssignmentView {
  game: PubGame
  nickname: string
  wishes: string[]
  note: string
  giftReady: boolean
}

/**
 * Bảng quản trò không nối được tên thật với nickname: danh sách người chơi và danh sách thiệp
 * là hai danh sách riêng, không chung id, không chung thứ tự, không kèm trạng thái treo thiệp theo tên.
 */
export interface AdminPerson {
  realName: string
  /** Chỉ có sau khi rút thiệp. */
  giftReady: boolean
  /** Đã tự mở thiệp mình tặng (Vòng 2). */
  drawn: boolean
  isAdmin: boolean
}

export interface AdminCard {
  slot: number
  nickname: string
  /** Đã treo thiệp chưa; chưa treo thì wishes rỗng. */
  hung: boolean
  decoy: boolean
  wishes: string[]
  note: string
}

export interface AdminView {
  game: PubGame
  people: AdminPerson[]
  cards: AdminCard[]
  /** Chỉ người chơi thật, không tính thiệp mẫu. */
  joined: number
  hung: number
  ready: number
  /** Số người đã tự mở thiệp mình tặng (Vòng 2). */
  drawn: number
  /** Số thiệp mẫu đang treo. */
  decoys: number
}

export interface RevealCard {
  nickname: string
  wishes: string[]
  note: string
  /** null khi chưa lật tên. */
  realName: string | null
  /** Người tặng; null khi chưa lật Santa. */
  santa: string | null
}

export interface RevealState {
  /** Số việc đã làm; gửi kèm lần bấm kế tiếp để bấm đúp chỉ tính một lần. */
  step: number
  total: number
  names: string[]
  /** Chỉ các thiệp đã mở. Thiệp cuối là thiệp đang lật. */
  cards: RevealCard[]
  /** Cả vòng ai tặng ai, chỉ có ở màn kết. */
  pairs: { realName: string; santa: string }[] | null
}

const isHung = (p: PlayerRow) => p.card_hung_at !== null && p.wishes !== null

/** Thiệp mẫu (xem lib/game.ts): treo trên cây như thiệp thật, nhưng không phải người chơi. */
export const DECOY_PREFIX = 'mau:'
export const isDecoy = (p: Pick<PlayerRow, 'google_sub'>) => p.google_sub.startsWith(DECOY_PREFIX)
const iso = (d: Date | string | null | undefined) =>
  d ? (d instanceof Date ? d : new Date(d)).toISOString() : null
const pubGame = (g: GameRow): PubGame => ({
  name: g.name,
  budget: g.budget,
  phase: g.phase,
  revealStartedAt: iso(g.reveal_started_at),
})
const vnCollator = new Intl.Collator('vi', { sensitivity: 'base' })
const hasOpened = (game: GameRow, me: PlayerRow) => game.phase === 'revealed' || !!me.drawn_at

export function round2Counts(players: PlayerRow[]): Round2Counts {
  const real = players.filter((p) => !isDecoy(p))
  return {
    total: real.length,
    drawn: real.filter((p) => !!p.drawn_at).length,
    ready: real.filter((p) => p.gift_ready).length,
  }
}

/** Từ lúc bắt đầu tặng quà, dưới gốc cây luôn đủ quà của mọi người, kể cả ai quên bấm Đã gói quà. */
function treeCounts(game: GameRow, players: PlayerRow[]): Round2Counts {
  const c = round2Counts(players)
  return game.reveal_started_at || game.phase === 'revealed' ? { ...c, ready: c.total } : c
}

export function treeView(game: GameRow, players: PlayerRow[], viewer: Viewer): TreeView {
  const signedIn = viewer.kind === 'user'
  const me = signedIn ? players.find((p) => p.google_sub === viewer.sub) ?? null : null
  const hung = players.filter(isHung).sort((a, b) => a.slot - b.slot)
  const afterDraw = game.phase !== 'join'
  const isAdminViewer =
    viewer.kind === 'user' && (viewer.admin === true || (!!game.admin_sub && game.admin_sub === viewer.sub))
  // Ai tặng ai: chỉ sau khi hiện tên cho cả team, và chỉ cho người trong cuộc chơi.
  const giverOf =
    game.phase === 'revealed' && (me || isAdminViewer)
      ? new Map(players.filter((p) => p.recipient_id).map((p) => [p.recipient_id, p.real_name]))
      : null

  const cards: TreeCard[] = hung.map((p) => {
    const card: TreeCard = { slot: p.slot, nickname: p.nickname }
    if (!signedIn) return card
    card.wishes = [...(p.wishes ?? [])]
    card.note = p.note ?? ''
    if (game.phase === 'revealed') card.realName = p.real_name
    const santa = giverOf?.get(p.id)
    if (santa) card.santa = santa
    if (me && p.id === me.id) card.mine = true
    if (me && afterDraw && hasOpened(game, me) && me.recipient_id === p.id) card.assigned = true
    return card
  })

  // Người đã đăng nhập thấy danh sách tên ở mọi vòng (quản trò chốt ngày 15/12, trước đó ẩn ở Vòng 1).
  // Không có thiệp mẫu trong danh sách tên.
  const names = signedIn
    ? players.filter((p) => !isDecoy(p)).map((p) => p.real_name).sort(vnCollator.compare)
    : null

  return {
    ...(isAdminViewer ? { adminLink: true as const } : {}),
    game: pubGame(game),
    signedIn,
    count: hung.length,
    cards,
    names,
    round2: afterDraw ? treeCounts(game, players) : null,
    me: me
      ? {
          nickname: me.nickname,
          hung: isHung(me),
          cardRemoved: me.card_removed,
          giftReady: me.gift_ready,
          drawn: !!me.drawn_at,
          assignmentChanged: !!me.assignment_changed,
        }
      : null,
  }
}

export function myCardView(game: GameRow, me: PlayerRow): MyCardView {
  return {
    game: pubGame(game),
    realName: me.real_name,
    nickname: me.nickname,
    wishes: me.wishes ? [...me.wishes] : ['', '', ''],
    note: me.note ?? '',
    hung: isHung(me),
    cardRemoved: me.card_removed,
  }
}

/** Thiệp bạn tặng: chỉ nickname và thiệp của người nhận, không bao giờ kèm tên thật. */
export function assignmentView(
  game: GameRow,
  me: PlayerRow,
  players: PlayerRow[],
): AssignmentView | null {
  if (game.phase === 'join' || !me.recipient_id) return null
  // Vòng 2: chỉ sau khi người chơi tự mở thiệp (màn đèn chạy). Vòng 3: hiện luôn.
  if (!hasOpened(game, me)) return null
  const r = players.find((p) => p.id === me.recipient_id)
  if (!r) return null
  return {
    game: pubGame(game),
    nickname: r.nickname,
    wishes: [...(r.wishes ?? [])],
    note: r.note ?? '',
    giftReady: me.gift_ready,
  }
}

/** Bảng quản trò: chỉ gọi sau khi đã xác minh phiên quản trò. Không có nickname đi kèm tên. */
export function adminView(game: GameRow, players: PlayerRow[], adminSub: string | null): AdminView {
  const afterDraw = game.phase !== 'join'
  const real = players.filter((p) => !isDecoy(p))
  const people = real
    .slice()
    .sort((a, b) => vnCollator.compare(a.real_name, b.real_name))
    .map((p): AdminPerson => ({
      realName: p.real_name,
      giftReady: afterDraw && p.gift_ready,
      drawn: afterDraw && !!p.drawn_at,
      isAdmin: adminSub !== null && p.google_sub === adminSub,
    }))
  // Mọi nickname (kể cả người chưa treo thiệp) để quản trò gỡ được; thiệp đã treo xếp trước.
  const cards = players
    .slice()
    .sort((a, b) => Number(isHung(b)) - Number(isHung(a)) || a.slot - b.slot)
    .map((p): AdminCard => ({
      slot: p.slot,
      nickname: p.nickname,
      hung: isHung(p),
      decoy: isDecoy(p),
      wishes: isHung(p) ? [...(p.wishes ?? [])] : [],
      note: isHung(p) ? (p.note ?? '') : '',
    }))
  return {
    game: pubGame(game),
    people,
    cards,
    joined: real.length,
    hung: real.filter(isHung).length,
    ready: afterDraw ? real.filter((p) => p.gift_ready).length : 0,
    drawn: afterDraw ? real.filter((p) => !!p.drawn_at).length : 0,
    decoys: players.filter(isDecoy).length,
  }
}

/**
 * Màn tặng quà quản trò chiếu cho cả team. Chỉ gọi sau khi đã xác minh phiên quản trò.
 * Chỉ trả phần đã lật (game.reveal_log): quản trò cũng chơi nên không được nhận trước
 * tên hay người tặng của thiệp chưa lật. Không bao giờ dùng cho trang của người chơi.
 */
export function revealView(game: GameRow, players: PlayerRow[]): RevealState | null {
  if (game.phase === 'join') return null
  if (game.phase === 'drawn' && !game.reveal_started_at) return null
  const ring = revealRing(game, players)
  const byId = new Map(ring.map((p, i) => [p.id, { p, santa: ring[(i + 1) % ring.length].real_name }]))
  const log = game.reveal_log ?? []
  const all = game.phase === 'revealed'
  const progress = replay(log)
  // Hiện tên từ xa, không lật: coi như mọi thiệp đã lật xong.
  const parts = all ? new Map([...progress.parts.keys(), ...byId.keys()].map((id) => [id, 2])) : progress.parts
  const ended = all || progress.ended
  return {
    step: log.length,
    total: ring.length,
    // Theo bảng chữ cái, để thứ tự không cho biết ai là người kế tiếp.
    names: ring.map((p) => p.real_name).sort(vnCollator.compare),
    cards: [...parts].flatMap(([id, part]) => {
      const x = byId.get(id)
      if (!x) return []
      return {
        nickname: x.p.nickname,
        wishes: [...(x.p.wishes ?? [])],
        note: x.p.note ?? '',
        realName: part >= 1 ? x.p.real_name : null,
        santa: part === 2 ? x.santa : null,
      }
    }),
    pairs: ended ? [...byId.values()].map(({ p, santa }) => ({ realName: p.real_name, santa })) : null,
  }
}
