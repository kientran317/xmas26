'use server'

// Mọi hành động ghi đều đi qua đây. Mỗi hàm tự kiểm tra phiên đăng nhập và vai trò,
// vì Server Action có thể bị gọi thẳng bằng POST, không chỉ từ giao diện.

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getDb } from '@/lib/db'
import {
  GameError,
  addDecoys,
  removeDecoys,
  draw,
  joinGame,
  markGiftReady,
  redraw,
  removeCard,
  removePlayer,
  reveal,
  saveCard,
  startReveal,
  updateSettings,
} from '@/lib/game'
import { getSession, isAdmin } from '@/lib/session'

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
  }, 'Đã rút thăm. Mỗi người đã có một lá thăm.')
}

export async function redrawAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await redraw(await getDb())
  }, 'Đã huỷ mọi lá thăm, cuộc chơi quay về giai đoạn 1.')
}

export async function revealAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await reveal(await getDb())
  }, 'Đã công bố cho cả team.')
}

export async function removePlayerAction(playerId: string): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    if (typeof playerId !== 'string') throw new GameError('Thiếu người chơi.')
    await removePlayer(await getDb(), playerId)
  }, 'Đã gỡ người chơi.')
}

export async function removeCardAction(slot: number): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    if (!Number.isInteger(slot)) throw new GameError('Thiếu thiệp.')
    await removeCard(await getDb(), slot)
  }, 'Đã gỡ thiệp. Người viết sẽ thấy lời nhắn viết lại.')
}

export async function addDecoysAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await addDecoys(await getDb(), 3)
  }, 'Đã treo 3 thiệp mẫu. Chúng tự biến mất khi bạn rút thăm.')
}

export async function removeDecoysAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await removeDecoys(await getDb())
  }, 'Đã gỡ hết thiệp mẫu.')
}

export async function startRevealAction(): Promise<ActionState> {
  return run(async () => {
    await requireAdmin()
    await startReveal(await getDb())
  })
}
