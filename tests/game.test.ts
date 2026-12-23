// Luồng nghiệp vụ chạy trên Postgres nhúng (PGlite), đối chiếu tiêu chí nghiệm thu.

import { beforeEach, describe, expect, it } from 'vitest'
import type { Db } from '@/lib/db'
import { isSingleRing, followsRing } from '@/lib/algo'
import {
  draw,
  drawMyCard,
  drawBlocker,
  findPlayer,
  joinGame,
  loadState,
  markGiftReady,
  redraw,
  removeCard,
  advanceReveal,
  resetReveal,
  removePlayer,
  removePlayerAtSlot,
  reveal,
  startReveal,
  addDecoys,
  removeDecoys,
  saveCard,
  updateSettings,
} from '@/lib/game'
import { adminView, assignmentView, revealView, treeView } from '@/lib/views'
import { freshDb, seededRng } from './helpers'

let db: Db
beforeEach(async () => {
  db = await freshDb()
})

const WISHES = ['Cacao', 'Sổ tay', 'Bút máy']

async function joinAndHang(n: number) {
  for (let i = 0; i < n; i++) {
    await joinGame(db, `sub-${i}`, `Người ${i}`)
    await saveCard(db, `sub-${i}`, WISHES, i % 2 ? 'Cỡ M' : '')
  }
}

async function ring() {
  const { players } = await loadState(db)
  return new Map(players.map((p) => [p.id, p.recipient_id!]))
}

describe('Tham gia', () => {
  it('gán nickname không trùng; cùng tài khoản Google chỉ tham gia một lần', async () => {
    const a = await joinGame(db, 'sub-a', 'An')
    const again = await joinGame(db, 'sub-a', 'Tên khác')
    expect(again.id).toBe(a.id)
    expect(again.real_name).toBe('An')
    for (let i = 0; i < 30; i++) await joinGame(db, `sub-${i}`, `P${i}`)
    const { players } = await loadState(db)
    expect(players).toHaveLength(31)
    expect(new Set(players.map((p) => p.nickname)).size).toBe(31)
    expect(new Set(players.map((p) => p.slot)).size).toBe(31)
  })

  it('đăng nhập lại (cùng google_sub) vào đúng người chơi', async () => {
    const a = await joinGame(db, 'sub-a', 'An')
    const found = await findPlayer(db, 'sub-a')
    expect(found?.nickname).toBe(a.nickname)
  })

  it('bắt buộc nhập tên', async () => {
    await expect(joinGame(db, 'sub-a', '   ')).rejects.toThrow(/nhập tên/)
  })

  it('không tham gia được sau khi rút thiệp', async () => {
    await joinAndHang(3)
    await draw(db)
    await expect(joinGame(db, 'sub-new', 'Muộn')).rejects.toThrow(/rút thiệp/)
  })

  it('trước khi rút thiệp người chơi thấy số đếm và danh sách tên, không nối tên với thiệp', async () => {
    await joinAndHang(4)
    const { game, players } = await loadState(db)
    const v = treeView(game, players, { kind: 'user', sub: 'sub-0' })
    expect(v.count).toBe(4)
    expect(v.names).toHaveLength(4)
    for (const c of v.cards) expect(c.realName).toBeUndefined()
  })
})

describe('Thiệp', () => {
  it('chỉ lưu được khi đủ 3 món quà; giới hạn độ dài', async () => {
    await joinGame(db, 'sub-a', 'An')
    await expect(saveCard(db, 'sub-a', ['A', 'B', ''], '')).rejects.toThrow(/đủ 3/)
    await expect(saveCard(db, 'sub-a', ['A', 'B'], '')).rejects.toThrow(/đủ 3/)
    await expect(saveCard(db, 'sub-a', ['A', 'B', 'x'.repeat(61)], '')).rejects.toThrow(/60/)
    await expect(saveCard(db, 'sub-a', WISHES, 'x'.repeat(81))).rejects.toThrow(/80/)
    await saveCard(db, 'sub-a', WISHES, '')
  })

  it('hiện trên cây ngay sau khi treo; sửa được trước khi rút thiệp, khoá sau đó', async () => {
    await joinAndHang(3)
    let s = await loadState(db)
    expect(treeView(s.game, s.players, { kind: 'user', sub: 'sub-1' }).count).toBe(3)
    await saveCard(db, 'sub-0', ['Mới 1', 'Mới 2', 'Mới 3'], 'Lưu ý mới')
    s = await loadState(db)
    const card = treeView(s.game, s.players, { kind: 'user', sub: 'sub-1' }).cards.find(
      (c) => c.wishes?.[0] === 'Mới 1',
    )
    expect(card?.note).toBe('Lưu ý mới')
    await draw(db)
    await expect(saveCard(db, 'sub-0', WISHES, '')).rejects.toThrow(/khoá/)
  })

  it('quản trò gỡ thiệp: thiệp biến mất, người viết thấy lời nhắn viết lại', async () => {
    await joinAndHang(3)
    const me = (await findPlayer(db, 'sub-0'))!
    await removeCard(db, me.slot)
    const s = await loadState(db)
    const v = treeView(s.game, s.players, { kind: 'user', sub: 'sub-0' })
    expect(v.count).toBe(2)
    expect(v.me?.cardRemoved).toBe(true)
    expect(v.me?.hung).toBe(false)
    await saveCard(db, 'sub-0', WISHES, '')
    expect((await findPlayer(db, 'sub-0'))?.card_removed).toBe(false)
  })
})

describe('Rút thiệp', () => {
  it('khoá khi còn người chưa treo thiệp, nói rõ thiếu bao nhiêu thiệp', async () => {
    await joinAndHang(3)
    await joinGame(db, 'sub-x', 'X')
    await joinGame(db, 'sub-y', 'Y')
    const { players } = await loadState(db)
    expect(drawBlocker(players)).toBe('Rút thiệp, còn thiếu 2 thiệp')
    await expect(draw(db)).rejects.toThrow('còn thiếu 2 thiệp')
  })

  it('khoá khi dưới 3 người', async () => {
    await joinAndHang(2)
    await expect(draw(db)).rejects.toThrow(/tối thiểu 3/)
  })

  it('mỗi người thấy đúng một thiệp không phải của mình; một vòng; không tặng qua lại', async () => {
    for (let seed = 0; seed < 5; seed++) {
      db = await freshDb()
      await joinAndHang(10)
      await draw(db, seededRng(seed))
      const r = await ring()
      expect(isSingleRing(r)).toBe(true)
      for (const [g, rec] of r) expect(r.get(rec)).not.toBe(g)
      const s = await loadState(db)
      expect(s.game.phase).toBe('drawn')
      for (const p of s.players) {
        expect(assignmentView(s.game, p, s.players)).toBeNull() // chưa mở thiệp
        await drawMyCard(db, p.google_sub)
      }
      const s2 = await loadState(db)
      for (const p of s2.players) {
        const a = assignmentView(s2.game, p, s2.players)!
        expect(a.nickname).not.toBe(p.nickname)
        const t = treeView(s2.game, s2.players, { kind: 'user', sub: p.google_sub })
        expect(t.cards.filter((c) => c.assigned)).toHaveLength(1)
      }
      expect(followsRing(s.game.reveal_order, r)).toBe(false)
      expect([...s.game.reveal_order].sort()).toEqual(s.players.map((p) => p.id).sort())
    }
  })

  it('ưu tiên người tặng cùng gu với người nhận, đọc từ thiệp', async () => {
    const cards = [
      ['Hạt cà phê', 'Phin cà phê', 'Trà ô long'],
      ['Áo khoác', 'Balo', 'Vớ'],
      ['Kem dưỡng tay', 'Son dưỡng', 'Xịt khoáng'],
      ['Sạc dự phòng', 'Tai nghe', 'Cáp sạc'],
    ]
    let sameTaste = 0
    const runs = 10
    for (let seed = 0; seed < runs; seed++) {
      db = await freshDb()
      for (let i = 0; i < 12; i++) {
        await joinGame(db, `sub-${i}`, `Người ${i}`)
        await saveCard(db, `sub-${i}`, cards[i % 4], '')
      }
      await draw(db, seededRng(seed))
      const r = await ring()
      expect(isSingleRing(r)).toBe(true)
      const { players } = await loadState(db)
      const group = new Map(players.map((p) => [p.id, p.wishes![0]]))
      for (const [g, rec] of r) if (group.get(g) === group.get(rec)) sameTaste++
    }
    // Rút thường: trung bình khoảng 2 trên 12 cặp cùng nhóm. Ưu tiên gu: cao hơn hẳn.
    expect(sameTaste / runs).toBeGreaterThan(4)
  })

  it('báo đã chuẩn bị quà chỉ sau khi rút thiệp', async () => {
    await joinAndHang(3)
    await expect(markGiftReady(db, 'sub-0')).rejects.toThrow(/chưa rút thiệp/)
    await draw(db)
    await expect(markGiftReady(db, 'sub-0')).rejects.toThrow(/mở thiệp/)
    await drawMyCard(db, 'sub-0')
    await markGiftReady(db, 'sub-0')
    expect((await findPlayer(db, 'sub-0'))?.gift_ready).toBe(true)
  })

  it('Rút lại đưa về giai đoạn đầu và xoá mọi kết quả rút thiệp', async () => {
    await joinAndHang(4)
    await draw(db)
    await drawMyCard(db, 'sub-1')
    await markGiftReady(db, 'sub-1')
    await redraw(db)
    const s = await loadState(db)
    expect(s.game.phase).toBe('join')
    expect(s.game.reveal_order).toEqual([])
    for (const p of s.players) {
      expect(p.recipient_id).toBeNull()
      expect(p.gift_ready).toBe(false)
      expect(p.drawn_at).toBeNull()
      expect(assignmentView(s.game, p, s.players)).toBeNull()
    }
    // Cuộc chơi chạy tiếp được: thêm người rồi rút lại
    await joinGame(db, 'sub-new', 'Mới')
    await saveCard(db, 'sub-new', WISHES, '')
    await draw(db)
    expect(isSingleRing(await ring())).toBe(true)
  })
})

describe('Vòng 2: mở thiệp mình tặng', () => {
  it('ghi nhận đã mở, gọi lại trả đúng thiệp đó', async () => {
    await joinAndHang(4)
    await draw(db, seededRng(1))
    const me = (await findPlayer(db, 'sub-0'))!
    const card = await drawMyCard(db, 'sub-0')
    const rec = (await loadState(db)).players.find((p) => p.id === me.recipient_id)!
    expect(card).toEqual({ slot: rec.slot, nickname: rec.nickname, wishes: rec.wishes, note: rec.note ?? '' })
    const first = (await findPlayer(db, 'sub-0'))!.drawn_at
    expect(first).not.toBeNull()
    expect(await drawMyCard(db, 'sub-0')).toEqual(card)
    expect(String((await findPlayer(db, 'sub-0'))!.drawn_at)).toBe(String(first))
  })

  it('từ chối ở giai đoạn 1 và với người chưa tham gia', async () => {
    await joinAndHang(3)
    await expect(drawMyCard(db, 'sub-0')).rejects.toThrow(/chưa rút thiệp/)
    await draw(db)
    await expect(drawMyCard(db, 'sub-la')).rejects.toThrow(/chưa tham gia/)
  })

  it('người rút lui: người tặng họ phải mở lại thiệp mới, trạng thái quà về chưa', async () => {
    await joinAndHang(5)
    await draw(db, seededRng(2))
    for (let i = 0; i < 5; i++) await drawMyCard(db, `sub-${i}`)
    const target = (await findPlayer(db, 'sub-3'))!
    const giverRow = (await loadState(db)).players.find((p) => p.recipient_id === target.id)!
    await markGiftReady(db, giverRow.google_sub)
    await removePlayer(db, target.id)
    const giver = (await findPlayer(db, giverRow.google_sub))!
    expect(giver.drawn_at).toBeNull()
    expect(giver.assignment_changed).toBe(true)
    expect(giver.gift_ready).toBe(false)
    await drawMyCard(db, giver.google_sub)
    expect((await findPlayer(db, giver.google_sub))!.assignment_changed).toBe(false)
  })
})

describe('Gỡ người chơi', () => {
  it('phase join: xoá người chơi và thiệp', async () => {
    await joinAndHang(3)
    const p = (await findPlayer(db, 'sub-1'))!
    await removePlayer(db, p.id)
    const s = await loadState(db)
    expect(s.players).toHaveLength(2)
    expect(await findPlayer(db, 'sub-1')).toBeNull()
  })

  it('sau khi rút thiệp: vòng nối lại đúng và chỉ một người đổi thiệp tặng', async () => {
    await joinAndHang(6)
    await draw(db, seededRng(9))
    const before = await ring()
    const target = (await findPlayer(db, 'sub-2'))!
    const giver = [...before].find(([, r]) => r === target.id)![0]
    await removePlayer(db, target.id)
    const after = await ring()
    expect(after.size).toBe(5)
    expect(isSingleRing(after)).toBe(true)
    const changed = [...after].filter(([g, r]) => before.get(g) !== r)
    expect(changed).toEqual([[giver, before.get(target.id)]])
    const s = await loadState(db)
    expect(s.game.reveal_order).not.toContain(target.id)
    expect(s.game.reveal_order).toHaveLength(5)
  })

  it('theo vị trí thiệp (slot): gỡ được cả người chưa treo thiệp và thiệp mẫu', async () => {
    await joinAndHang(3)
    await joinGame(db, 'sub-chua-treo', 'Chưa Treo')
    const p = (await findPlayer(db, 'sub-chua-treo'))!
    await removePlayerAtSlot(db, p.slot)
    expect(await findPlayer(db, 'sub-chua-treo')).toBeNull()
    await addDecoys(db, 1)
    const decoy = (await loadState(db)).players.find((x) => x.google_sub.startsWith('mau:'))!
    await removePlayerAtSlot(db, decoy.slot)
    const s = await loadState(db)
    expect(s.players).toHaveLength(3)
    await expect(removePlayerAtSlot(db, 99999)).rejects.toThrow(/Không tìm thấy/)
  })

  it('sau khi rút thiệp, theo slot: vòng vẫn liền', async () => {
    await joinAndHang(5)
    await draw(db, seededRng(4))
    const target = (await findPlayer(db, 'sub-3'))!
    await removePlayerAtSlot(db, target.slot)
    const after = await ring()
    expect(after.size).toBe(4)
    expect(isSingleRing(after)).toBe(true)
  })

  it('sau khi rút thiệp: không gỡ được nếu còn dưới 3 người', async () => {
    await joinAndHang(3)
    await draw(db)
    const p = (await findPlayer(db, 'sub-0'))!
    await expect(removePlayer(db, p.id)).rejects.toThrow(/tối thiểu 3/)
  })
})

describe('Công bố', () => {
  it('chỉ công bố được sau khi rút thiệp; sau đó cây hiện tên thật', async () => {
    await joinAndHang(4)
    await expect(reveal(db)).rejects.toThrow()
    await draw(db)
    await reveal(db)
    const s = await loadState(db)
    expect(s.game.phase).toBe('revealed')
    const v = treeView(s.game, s.players, { kind: 'user', sub: 'sub-0' })
    expect(v.cards.every((c) => c.realName?.startsWith('Người'))).toBe(true)
    expect(JSON.stringify(v)).not.toMatch(/recipient|giver/)
    // Sau công bố không đổi được gì nữa
    await expect(updateSettings(db, 'Tên', 'Ngân sách')).rejects.toThrow()
    await expect(removePlayer(db, s.players[0].id)).rejects.toThrow()
    await expect(redraw(db)).rejects.toThrow()
  })

  it('mở màn công bố: ghi mốc cho mọi người thấy, mới trả tên thật, và khoá Rút lại', async () => {
    await joinAndHang(4)
    await expect(startReveal(db)).rejects.toThrow()
    await draw(db)
    let s = await loadState(db)
    expect(revealView(s.game, s.players)).toBeNull()
    await startReveal(db)
    s = await loadState(db)
    expect(revealView(s.game, s.players)).toMatchObject({ total: 4, pairs: null })
    const v = treeView(s.game, s.players, { kind: 'guest' })
    expect(v.game.revealStartedAt).toMatch(/^\d{4}-/)
    await expect(redraw(db)).rejects.toThrow(/bắt đầu tặng quà/)
    await expect(removePlayer(db, s.players[0].id)).rejects.toThrow(/bắt đầu tặng quà/)
  })

  const view = async () => {
    const s = await loadState(db)
    return { ...s, v: revealView(s.game, s.players)! }
  }
  const step = async (pick?: string) => {
    await advanceReveal(db, (await view()).v.step, pick)
    return (await view()).v
  }

  it('lật nối vòng: nhớ chỗ đang lật, bấm đúp chỉ tính một lần, dừng ở màn kết', async () => {
    await joinAndHang(4)
    await draw(db)
    await expect(advanceReveal(db, 0)).rejects.toThrow(/Chưa bắt đầu/)
    await startReveal(db)
    let { v } = await view()
    expect(v.cards).toMatchObject([{ realName: null, santa: null }])
    await Promise.all([advanceReveal(db, v.step), advanceReveal(db, v.step)])
    await startReveal(db) // mở lại màn không làm mất chỗ đang lật
    v = (await view()).v
    expect(v.cards).toHaveLength(1)
    expect(v.cards[0].realName).toBeTruthy()
    expect(v.cards[0].santa).toBeNull()
    let clicks = 0
    for (; !v.pairs && clicks < 50; clicks++) {
      const before = v.cards.at(-1)!
      v = await step()
      // Santa vừa lộ là người nhận kế tiếp
      if (before.santa && !v.pairs) expect(v.cards.at(-1)!.realName).toBe(before.santa)
    }
    expect(clicks).toBe(1 + 3 * 2 + 1)
    const len = v.step
    expect((await step()).step).toBe(len)
  })

  it('tự chọn thiệp xen với nối vòng: không lộ tên trước, mỗi thiệp lật đúng một lần, đủ mọi người', async () => {
    await joinAndHang(7)
    await draw(db)
    await startReveal(db)
    const { players, v: first } = await view()
    const byName = new Map(players.map((p) => [p.real_name, p]))
    let v = first
    const rng = seededRng(5)
    for (let k = 0; !v.pairs && k < 200; k++) {
      if (rng(3) === 0) {
        const n = players[rng(players.length)].nickname
        const was = v.cards.find((c) => c.nickname === n)
        v = await step(n)
        const now = v.cards.find((c) => c.nickname === n)!
        // Bấm chọn chỉ mở thiệp, không tự lật thêm tên hay Santa
        expect([now.realName, now.santa]).toEqual([was?.realName ?? null, was?.santa ?? null])
        if (!was?.santa) expect(v.cards.at(-1)!.nickname).toBe(n)
      } else v = await step()
    }
    expect(v.pairs).toHaveLength(7)
    expect(new Set(v.cards.map((c) => c.nickname)).size).toBe(7)
    for (const c of [...v.cards, ...v.pairs!]) expect(byName.get(c.santa!)!.recipient_id).toBe(byName.get(c.realName!)!.id)
  })

  it('đặt lại màn tặng quà: úp hết thiệp, giữ kết quả rút và quà, mở đầu bằng thiệp khác', async () => {
    await joinAndHang(5)
    await draw(db)
    await drawMyCard(db, 'sub-0')
    await markGiftReady(db, 'sub-0')
    await startReveal(db)
    const opener = (await view()).v.cards[0].nickname
    await step()
    await step()
    const before = (await view()).players.map((p) => [p.id, p.recipient_id, p.gift_ready])
    await resetReveal(db)
    const s = await loadState(db)
    expect(revealView(s.game, s.players)).toBeNull()
    expect(s.game).toMatchObject({ phase: 'drawn', reveal_started_at: null, reveal_log: [] })
    expect(s.players.map((p) => [p.id, p.recipient_id, p.gift_ready])).toEqual(before)
    await startReveal(db)
    const { v } = await view()
    expect(v.total).toBe(5)
    expect(v.cards).toMatchObject([{ realName: null, santa: null }])
    expect(v.cards[0].nickname).not.toBe(opener)
    await reveal(db)
    await expect(resetReveal(db)).rejects.toThrow()
  })

  it('chọn nickname của người đã lộ là Santa: vẫn chưa hiện tên, vì cả team chưa biết đó là ai', async () => {
    await joinAndHang(5)
    await draw(db)
    await startReveal(db)
    await step()
    const santa = (await step()).cards[0].santa
    const nick = (await view()).players.find((p) => p.real_name === santa)!.nickname
    const v = await step(nick)
    expect(v.cards.at(-1)).toMatchObject({ nickname: nick, realName: null, santa: null })
    await expect(step('Không Có')).resolves.toMatchObject({ step: v.step })
  })

  it('sau khi có người bị gỡ, vòng lật vẫn đủ những người còn lại', async () => {
    await joinAndHang(6)
    await draw(db)
    const before = await loadState(db)
    await removePlayer(db, before.game.reveal_order[0])
    await startReveal(db)
    const s = await loadState(db)
    expect(revealView(s.game, s.players)?.total).toBe(5)
  })

  it('sửa thiết lập trước khi công bố', async () => {
    await updateSettings(db, 'Noel 2026', '300.000 đến 400.000 đ')
    const s = await loadState(db)
    expect(s.game.name).toBe('Noel 2026')
    expect(s.game.budget).toBe('300.000 đến 400.000 đ')
  })
})

describe('Thiệp mẫu', () => {
  it('treo trên cây như thiệp thật, không tính là người chơi, tự gỡ hết khi rút thiệp', async () => {
    await addDecoys(db, 3, seededRng(7))
    let s = await loadState(db)
    const guest = treeView(s.game, s.players, { kind: 'guest' })
    expect(guest.count).toBe(3)
    expect(JSON.stringify(guest)).not.toMatch(/mẫu|mau:/i)
    // Chỉ thiệp mẫu thì chưa rút thiệp được
    await expect(draw(db)).rejects.toThrow(/tối thiểu 3/)
    let board = adminView(s.game, s.players, null)
    expect(board.joined).toBe(0)
    expect(board.decoys).toBe(3)
    expect(board.cards).toHaveLength(3)
    expect(board.people).toHaveLength(0)

    await joinAndHang(3)
    s = await loadState(db)
    expect(treeView(s.game, s.players, { kind: 'guest' }).count).toBe(6)
    await draw(db, seededRng(3))
    s = await loadState(db)
    expect(s.players).toHaveLength(3)
    expect(s.players.every((p) => !p.google_sub.startsWith('mau:'))).toBe(true)
    expect(isSingleRing(new Map(s.players.map((p) => [p.id, p.recipient_id as string])))).toBe(true)
    expect(s.game.reveal_order).toHaveLength(3)
    board = adminView(s.game, s.players, null)
    expect(board.decoys).toBe(0)
  })

  it('gỡ thiệp mẫu thủ công, và chỉ thêm được ở giai đoạn tham gia', async () => {
    await addDecoys(db, 3)
    await removeDecoys(db)
    expect((await loadState(db)).players).toHaveLength(0)
    await addDecoys(db, 2)
    await joinAndHang(3)
    await draw(db)
    await expect(addDecoys(db, 3)).rejects.toThrow()
  })
})
