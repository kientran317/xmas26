// Đọc dữ liệu cho trang, đã cắt theo quyền xem của người đang đăng nhập.
import 'server-only'
import { getDb } from './db'
import { drawBlocker, findPlayer, loadState } from './game'
import { getSession, isAdmin } from './session'
import {
  adminView,
  assignmentView,
  myCardView,
  revealView,
  treeView,
  type Viewer,
} from './views'

export async function currentViewer(): Promise<Viewer> {
  const s = await getSession()
  return s ? { kind: 'user', sub: s.sub, admin: isAdmin(s) } : { kind: 'guest' }
}

export async function getTree() {
  const [db, viewer] = await Promise.all([getDb(), currentViewer()])
  const { game, players } = await loadState(db)
  return treeView(game, players, viewer)
}

/** Người chơi đang đăng nhập, hoặc null. */
export async function getMe() {
  const s = await getSession()
  if (!s) return { session: null, game: null, me: null }
  const db = await getDb()
  const { game, players } = await loadState(db)
  const me = players.find((p) => p.google_sub === s.sub) ?? null
  return {
    session: s,
    game: { name: game.name, budget: game.budget, phase: game.phase },
    me: me ? myCardView(game, me) : null,
    assignment: me ? assignmentView(game, me, players) : null,
  }
}

export async function getAdminData() {
  const s = await getSession()
  if (!isAdmin(s)) return null
  const db = await getDb()
  const { game, players } = await loadState(db)
  return {
    board: adminView(game, players, s.sub),
    reveal: revealView(game, players),
    blocker: drawBlocker(players),
  }
}

export async function findMyPlayer() {
  const s = await getSession()
  if (!s) return null
  return findPlayer(await getDb(), s.sub)
}
