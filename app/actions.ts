'use server'

// Mọi hành động ghi đều đi qua đây. Mỗi hàm tự kiểm tra phiên đăng nhập và vai trò,
// vì Server Action có thể bị gọi thẳng bằng POST, không chỉ từ giao diện.

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getDb } from '@/lib/db'
import {
  GameError,
  addDecoys,
  advanceReveal,
  removeDecoys,
  draw,
  drawMyCard,
  joinGame,
  loadState,
  type DrawnCard,
  markGiftReady,
  redraw,
  removePlayerAtSlot,
  resetReveal,
  reveal,
  saveCard,
  startReveal,
  updateSettings,
} from '@/lib/game'
import { getSession, isAdmin } from '@/lib/session'
import { revealView, type RevealState } from '@/lib/views'

export type ActionState = { error?: string; ok?: string } | undefined

async function run(fn: () => Promise<void>, okMsg?: string): Promise<ActionState> {
  try {
    await fn()
  } catch (e) {
    if (e instanceof GameError) return { error: e.message }
    console.error(e)
    return { error: 'Có lỗi xảy ra, thử lại sau ít phút nhé.' }
  }
  revalidatePath('/', 'layout')
  return okMsg ? { ok: okMsg } : {}
}

async function requireUser() {
  const s = await getSession()
  if (!s) throw new GameError('Bạn cần đăng nhập Google trước.')
  return s
}

async function requireAdmin() {
  const s = await getSession()
  if (!isAdmin(s)) throw new GameError('Chỉ tài khoản quản trò làm được việc này.')
  return s
}

// ---------- Người chơi ----------

export async function joinAction(_: ActionState, form: FormData): Promise<ActionState> {
  const res = await run(async () => {
    const s = await requireUser()
    await joinGame(await getDb(), s.sub, form.get('name'))
  })
  if (res?.error) return res
  redirect('/tham-gia')
}

export async function saveCardAction(_: ActionState, form: FormData): Promise<ActionState> {
  const res = await run(async () => {
    const s = await requireUser()
    await saveCard(
      await getDb(),
      s.sub,
      [form.get('w1'), form.get('w2'), form.get('w3')],
      form.get('note'),
    )
  })
  if (res?.error) return res
  redirect('/?da-treo=1')
}

/** Vòng 2: người chơi bấm Rút thiệp. Trả thiệp được chia để chạy màn đèn rồi mở thiệp. */
export async function drawMyCardAction(): Promise<{ error?: string; card?: DrawnCard }> {
  try {
    const s = await requireUser()
    const card = await drawMyCard(await getDb(), s.sub)
    revalidatePath('/', 'layout')
    return { card }
  } catch (e) {
    if (e instanceof GameError) return { error: e.message }
    console.error(e)
    return { error: 'Có lỗi xảy ra, thử lại sau ít phút nhé.' }
  }
}

export async function giftReadyAction(ready: boolean): Promise<ActionState> {
  return run(async () => {
    const s = await requireUser()
    await markGiftReady(await getDb(), s.sub, ready)
  })
}

// ---------- Quản trò ----------

export async function settingsAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await updateSettings(await getDb(), form.get('name'), form.get('budget'))
  }, 'Đã lưu thiết lập.')
}

export async function drawAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await draw(await getDb())
  }, 'Đã rút thiệp. Mỗi người đã có một thiệp để tặng.')
}

export async function redrawAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await redraw(await getDb())
  }, 'Đã huỷ kết quả rút thiệp, cuộc chơi quay về giai đoạn 1.')
}

export async function revealAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await reveal(await getDb())
  }, 'Đã hiện tên cho cả team.')
}

export async function removePlayerAtSlotAction(slot: number): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    if (!Number.isInteger(slot)) throw new GameError('Thiếu người chơi.')
    await removePlayerAtSlot(await getDb(), slot)
  }, 'Đã gỡ người chơi.')
}

export async function addDecoysAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await addDecoys(await getDb(), 3)
  }, 'Đã treo 3 thiệp mẫu. Chúng tự biến mất khi bạn rút thiệp.')
}

export async function removeDecoysAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await removeDecoys(await getDb())
  }, 'Đã gỡ hết thiệp mẫu.')
}

export async function resetRevealAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await resetReveal(await getDb())
  }, 'Đã đặt lại màn tặng quà về lúc chưa bắt đầu.')
}

async function revealStep(fn: () => Promise<void>): Promise<{ error?: string; state?: RevealState }> {
  const r = await run(async () => {
    await requireAdmin()
    await fn()
  })
  if (r?.error) return { error: r.error }
  const { game, players } = await loadState(await getDb())
  return { state: revealView(game, players) ?? undefined }
}

/** Mở buổi tặng quà: app của mọi người hiện mốc này. */
export async function startRevealAction() {
  return revealStep(async () => startReveal(await getDb()))
}

/** Lật tiếp theo vòng, hoặc mở thiệp có nickname được chọn; chỉ trả phần đã lật. */
export async function advanceRevealAction(from: number, pick?: string) {
  return revealStep(async () => {
    if (!Number.isInteger(from) || (pick !== undefined && typeof pick !== 'string')) throw new GameError('Thiếu bước đang lật.')
    await advanceReveal(await getDb(), from, pick)
  })
}
