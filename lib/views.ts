// Quyền xem: máy chủ chỉ trả cho mỗi người phần họ được xem.
// Mỗi hàm ở đây nhận dữ liệu đầy đủ từ cơ sở dữ liệu và cắt ra đúng phần được phép.
// Bảng quyền xem nằm ở docs/ban-giao.md, mục "Quyền xem do máy chủ quyết định".

export type Phase = 'join' | 'drawn' | 'revealed'

export interface GameRow {
  name: string
  budget: string
  phase: Phase
  reveal_order: string[]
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
}

/** Người xem: khách chưa đăng nhập, hoặc người đã đăng nhập Google (có thể chưa tham gia). */
export type Viewer = { kind: 'guest' } | { kind: 'user'; sub: string }

export interface TreeCard {
  slot: number
  nickname: string
  /** Chỉ có khi người xem đã đăng nhập. */
  wishes?: string[]
  note?: string
  /** Chỉ có sau khi công bố. */
  realName?: string
  /** Thiệp của chính người xem. */
  mine?: boolean
  /** Thiệp người xem được gán để tặng (chỉ người đó thấy). */
  assigned?: boolean
}

export interface TreeView {
  game: { name: string; budget: string; phase: Phase }
  signedIn: boolean
  /** Số thiệp đã treo, không kèm tổng số người. */
  count: number
  cards: TreeCard[]
  /** Danh sách tên thật theo bảng chữ cái, không kèm nickname. Chỉ từ khi rút thăm. */
  names: string[] | null
  me: { nickname: string; hung: boolean; cardRemoved: boolean; giftReady: boolean } | null
}

export interface MyCardView {
  game: { name: string; budget: string; phase: Phase }
  realName: string
  nickname: string
  wishes: string[]
  note: string
  hung: boolean
  cardRemoved: boolean
}

export interface AssignmentView {
  game: { name: string; budget: string; phase: Phase }
  nickname: string
  wishes: string[]
  note: string
  giftReady: boolean
}

export interface AdminRow {
  id: string
  realName: string
  nickname: string
  hung: boolean
  wishes: string[]
  note: string
  recipient: { nickname: string; realName: string } | null
  giver: { nickname: string; realName: string } | null
  giftReady: boolean
  isAdmin: boolean
}

export interface AdminView {
  game: { name: string; budget: string; phase: Phase }
  players: AdminRow[]
  joined: number
  hung: number
  ready: number
}

export interface RevealCard {
  nickname: string
  realName: string
  wishes: string[]
}

const isHung = (p: PlayerRow) => p.card_hung_at !== null && p.wishes !== null
const pubGame = (g: GameRow) => ({ name: g.name, budget: g.budget, phase: g.phase })
const vnCollator = new Intl.Collator('vi', { sensitivity: 'base' })

export function treeView(game: GameRow, players: PlayerRow[], viewer: Viewer): TreeView {
  const signedIn = viewer.kind === 'user'
  const me = signedIn ? players.find((p) => p.google_sub === viewer.sub) ?? null : null
  const hung = players.filter(isHung).sort((a, b) => a.slot - b.slot)
  const afterDraw = game.phase !== 'join'

  const cards: TreeCard[] = hung.map((p) => {
    const card: TreeCard = { slot: p.slot, nickname: p.nickname }
    if (!signedIn) return card
    card.wishes = [...(p.wishes ?? [])]
    card.note = p.note ?? ''
    if (game.phase === 'revealed') card.realName = p.real_name
    if (me && p.id === me.id) card.mine = true
    if (me && afterDraw && me.recipient_id === p.id) card.assigned = true
    return card
  })

  const names =
    signedIn && afterDraw ? players.map((p) => p.real_name).sort(vnCollator.compare) : null

  return {
    game: pubGame(game),
    signedIn,
    count: hung.length,
    cards,
    names,
    me: me
      ? {
          nickname: me.nickname,
          hung: isHung(me),
          cardRemoved: me.card_removed,
          giftReady: me.gift_ready,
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

/** Lá thăm: chỉ nickname và thiệp của người nhận, không bao giờ kèm tên thật. */
export function assignmentView(
  game: GameRow,
  me: PlayerRow,
  players: PlayerRow[],
): AssignmentView | null {
  if (game.phase === 'join' || !me.recipient_id) return null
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

/** Bảng bí mật: chỉ gọi sau khi đã xác minh phiên quản trò. */
export function adminView(game: GameRow, players: PlayerRow[], adminSub: string | null): AdminView {
  const byId = new Map(players.map((p) => [p.id, p]))
  const rows = players
    .slice()
    .sort((a, b) => vnCollator.compare(a.real_name, b.real_name))
    .map((p): AdminRow => {
      const r = p.recipient_id ? byId.get(p.recipient_id) : undefined
      const giver = players.find((x) => x.recipient_id === p.id)
      return {
        id: p.id,
        realName: p.real_name,
        nickname: p.nickname,
        hung: isHung(p),
        wishes: p.wishes ? [...p.wishes] : [],
        note: p.note ?? '',
        recipient: r ? { nickname: r.nickname, realName: r.real_name } : null,
        giver: giver ? { nickname: giver.nickname, realName: giver.real_name } : null,
        giftReady: p.gift_ready,
        isAdmin: adminSub !== null && p.google_sub === adminSub,
      }
    })
  return {
    game: pubGame(game),
    players: rows,
    joined: players.length,
    hung: players.filter(isHung).length,
    ready: players.filter((p) => p.gift_ready).length,
  }
}

/** Màn công bố: theo reveal_order, chỉ nickname, tên thật và wishlist. Không có ai tặng ai. */
export function revealView(game: GameRow, players: PlayerRow[]): RevealCard[] {
  const byId = new Map(players.map((p) => [p.id, p]))
  return game.reveal_order
    .map((id) => byId.get(id))
    .filter((p): p is PlayerRow => !!p)
    .map((p) => ({ nickname: p.nickname, realName: p.real_name, wishes: [...(p.wishes ?? [])] }))
}
