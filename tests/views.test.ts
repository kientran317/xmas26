// Mỗi khối describe ứng với một dòng của bảng "Quyền xem do máy chủ quyết định"
// trong docs/ban-giao.md; mỗi it ứng với một cột: người chơi ở phase join, drawn, revealed, quản trò.

import { describe, expect, it } from 'vitest'
import {
  adminView,
  assignmentView,
  myCardView,
  revealView,
  treeView,
  type GameRow,
  type Phase,
  type PlayerRow,
  type Viewer,
} from '@/lib/views'

const NAMES = ['An', 'Bình', 'Chi', 'Dũng']
const NICKS = ['Hungry Star', 'Sunburnt Snowman', 'Chatty Candy Cane', 'Sneaky Elf']

function makePlayers(phase: Phase): PlayerRow[] {
  const ps = NAMES.map((name, i) => ({
    id: `id-${i}`,
    google_sub: `sub-${i}`,
    real_name: name,
    nickname: NICKS[i],
    slot: [3, 0, 5, 1][i],
    wishes: [`Quà ${i}a`, `Quà ${i}b`, `Quà ${i}c`],
    note: `Lưu ý ${i}`,
    card_hung_at: new Date('2026-12-10T10:00:00Z'),
    card_removed: false,
    recipient_id: null as string | null,
    gift_ready: false,
  }))
  if (phase !== 'join') {
    // Vòng: An -> Chi -> Dũng -> Bình -> An
    ps[0].recipient_id = 'id-2'
    ps[2].recipient_id = 'id-3'
    ps[3].recipient_id = 'id-1'
    ps[1].recipient_id = 'id-0'
    ps[2].gift_ready = true
  }
  return ps
}

const game = (phase: Phase): GameRow => ({
  name: 'Giáng sinh team Product',
  budget: '350.000 đến 500.000 đ',
  phase,
  reveal_order: phase === 'join' ? [] : ['id-3', 'id-0', 'id-1', 'id-2'],
})

const PHASES: Phase[] = ['join', 'drawn', 'revealed']
const guest: Viewer = { kind: 'guest' }
const an: Viewer = { kind: 'user', sub: 'sub-0' } // An, tặng Chi (Chatty Candy Cane), được Bình tặng
const outsider: Viewer = { kind: 'user', sub: 'sub-x' } // đã đăng nhập, chưa tham gia

/** Mọi thứ máy chủ gửi cho người chơi, dạng chuỗi JSON. */
function playerPayloads(phase: Phase, viewer: Viewer): string[] {
  const g = game(phase)
  const ps = makePlayers(phase)
  const out = [JSON.stringify(treeView(g, ps, viewer))]
  const me = viewer.kind === 'user' ? ps.find((p) => p.google_sub === viewer.sub) : undefined
  if (me) {
    out.push(JSON.stringify(myCardView(g, me)))
    out.push(JSON.stringify(assignmentView(g, me, ps)))
  }
  return out
}

/**
 * True nếu payload để lộ tên thật đi kèm nickname của một người KHÁC người xem:
 * cùng nằm trong một object JSON (một bản ghi), như {nickname, realName}.
 */
function leaksNameWithNickname(payload: string, viewerSub: string | null): boolean {
  const objects: Record<string, unknown>[] = []
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') {
      objects.push(v as Record<string, unknown>)
      Object.values(v).forEach(walk)
    }
  }
  walk(JSON.parse(payload))
  return objects.some((o) => {
    const values = Object.values(o).filter((x): x is string => typeof x === 'string')
    return NAMES.some(
      (name, i) => `sub-${i}` !== viewerSub && values.includes(name) && values.includes(NICKS[i]),
    )
  })
}

describe('Dòng 1: cây (nickname, wishes, note, slot của thiệp đã treo)', () => {
  it.each(PHASES)('người chơi, phase %s: có, chỉ thêm real_name khi revealed', (phase) => {
    const v = treeView(game(phase), makePlayers(phase), an)
    expect(v.cards).toHaveLength(4)
    for (const c of v.cards) {
      expect(c.nickname).toBeTruthy()
      expect(c.wishes).toHaveLength(3)
      expect(typeof c.note).toBe('string')
      expect(typeof c.slot).toBe('number')
      if (phase === 'revealed') expect(c.realName).toBeTruthy()
      else expect(c.realName).toBeUndefined()
    }
    // Xếp theo slot, không theo thứ tự tham gia
    expect(v.cards.map((c) => c.slot)).toEqual([0, 1, 3, 5])
  })

  it('quản trò: có, trong bảng bí mật', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), 'sub-0')
    for (const r of v.players) {
      expect(r.nickname).toBeTruthy()
      expect(r.wishes).toHaveLength(3)
    }
  })

  it.each(PHASES)('khách chưa đăng nhập, phase %s: chỉ nickname và slot', (phase) => {
    const v = treeView(game(phase), makePlayers(phase), guest)
    for (const c of v.cards) expect(Object.keys(c).sort()).toEqual(['nickname', 'slot'])
    const json = JSON.stringify(v)
    expect(json).not.toContain('Quà')
    expect(json).not.toContain('Lưu ý')
    for (const n of NAMES) expect(json).not.toContain(`"${n}"`)
  })

  it('đã đăng nhập nhưng chưa tham gia vẫn đọc được thiệp dưới nickname', () => {
    const v = treeView(game('join'), makePlayers('join'), outsider)
    expect(v.cards[0].wishes).toHaveLength(3)
    expect(v.me).toBeNull()
  })

  it('thiệp chưa treo hoặc đã bị gỡ không hiện trên cây', () => {
    const ps = makePlayers('join')
    ps[1].card_hung_at = null
    ps[1].wishes = null
    const v = treeView(game('join'), ps, an)
    expect(v.cards.map((c) => c.nickname)).not.toContain(NICKS[1])
    expect(v.count).toBe(3)
  })

  it('thiệp trả về không kèm giờ treo, id hay google_sub', () => {
    for (const phase of PHASES) {
      const json = JSON.stringify(treeView(game(phase), makePlayers(phase), an))
      expect(json).not.toContain('2026-12-10')
      expect(json).not.toContain('id-')
      expect(json).not.toContain('sub-')
    }
  })
})

describe('Dòng 2: số thiệp đã treo, không kèm tổng số người', () => {
  it.each(PHASES)('người chơi, phase %s: có', (phase) => {
    const ps = makePlayers(phase)
    ps[3].card_hung_at = null
    ps[3].wishes = null
    const v = treeView(game(phase), ps, an)
    expect(v.count).toBe(3)
    expect(v).not.toHaveProperty('total')
    if (phase === 'join') expect(JSON.stringify(v)).not.toMatch(/"(joined|players|total)"/)
  })

  it('quản trò: có', () => {
    const ps = makePlayers('join')
    ps[3].card_hung_at = null
    const v = adminView(game('join'), ps, null)
    expect(v.hung).toBe(3)
    expect(v.joined).toBe(4)
  })
})

describe('Dòng 3: danh sách real_name theo bảng chữ cái, không kèm nickname', () => {
  it('người chơi, phase join: không', () => {
    const v = treeView(game('join'), makePlayers('join'), an)
    expect(v.names).toBeNull()
    for (const n of NAMES.slice(1)) expect(JSON.stringify(v)).not.toContain(`"${n}"`)
  })

  it.each(['drawn', 'revealed'] as Phase[])('người chơi, phase %s: có, theo bảng chữ cái', (phase) => {
    const v = treeView(game(phase), makePlayers(phase), an)
    expect(v.names).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })

  it('danh sách tên không cùng thứ tự với danh sách thiệp', () => {
    const v = treeView(game('drawn'), makePlayers('drawn'), an)
    // Thiệp xếp theo slot: Sunburnt(Bình), Sneaky(Dũng), Hungry(An), Chatty(Chi)
    expect(v.cards.map((c) => c.nickname)).toEqual([NICKS[1], NICKS[3], NICKS[0], NICKS[2]])
    expect(v.names).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })

  it('quản trò: có', () => {
    const v = adminView(game('join'), makePlayers('join'), null)
    expect(v.players.map((p) => p.realName)).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })
})

describe('Dòng 4: bản ghi của chính mình (tên, nickname, thiệp)', () => {
  it.each(PHASES)('người chơi, phase %s: có', (phase) => {
    const ps = makePlayers(phase)
    const v = myCardView(game(phase), ps[0])
    expect(v.realName).toBe('An')
    expect(v.nickname).toBe('Hungry Star')
    expect(v.wishes).toEqual(['Quà 0a', 'Quà 0b', 'Quà 0c'])
    const t = treeView(game(phase), ps, an)
    expect(t.me?.nickname).toBe('Hungry Star')
    expect(t.cards.find((c) => c.mine)?.nickname).toBe('Hungry Star')
    expect(t.cards.filter((c) => c.mine)).toHaveLength(1)
  })

  it('quản trò: có', () => {
    const v = adminView(game('join'), makePlayers('join'), 'sub-0')
    const me = v.players.find((p) => p.isAdmin)
    expect(me?.realName).toBe('An')
    expect(me?.nickname).toBe('Hungry Star')
  })
})

describe('Dòng 5: lá thăm của mình (nickname và thiệp người nhận)', () => {
  it('người chơi, phase join: không', () => {
    const ps = makePlayers('join')
    expect(assignmentView(game('join'), ps[0], ps)).toBeNull()
    const t = treeView(game('join'), ps, an)
    expect(t.cards.some((c) => c.assigned)).toBe(false)
  })

  it.each(['drawn', 'revealed'] as Phase[])('người chơi, phase %s: có, không kèm tên thật', (phase) => {
    const ps = makePlayers(phase)
    const v = assignmentView(game(phase), ps[0], ps)!
    expect(v.nickname).toBe('Chatty Candy Cane')
    expect(v.wishes).toEqual(['Quà 2a', 'Quà 2b', 'Quà 2c'])
    expect(JSON.stringify(v)).not.toContain('"Chi"')
    const t = treeView(game(phase), ps, an)
    expect(t.cards.filter((c) => c.assigned).map((c) => c.nickname)).toEqual(['Chatty Candy Cane'])
  })

  it('quản trò: có, cột Tặng cho', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), null)
    expect(v.players.find((p) => p.realName === 'An')?.recipient).toEqual({
      nickname: 'Chatty Candy Cane',
      realName: 'Chi',
    })
  })
})

describe('Dòng 6: ai tặng mình', () => {
  it.each(PHASES)('người chơi, phase %s: không', (phase) => {
    for (const p of playerPayloads(phase, an)) {
      // Bình (Sunburnt Snowman) tặng An. Không payload nào được nối Bình với An.
      expect(p).not.toMatch(/giver/i)
      expect(p).not.toContain('id-1')
      expect(p).not.toContain('sub-1')
    }
    // Lá thăm chỉ nói An tặng ai, không nói ai tặng An
    const ps = makePlayers(phase)
    const a = assignmentView(game(phase), ps[0], ps)
    if (a) expect(a.nickname).not.toBe('Sunburnt Snowman')
  })

  it('quản trò: có', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), null)
    expect(v.players.find((p) => p.realName === 'An')?.giver).toEqual({
      nickname: 'Sunburnt Snowman',
      realName: 'Bình',
    })
  })
})

describe('Dòng 7: bảng bí mật (real_name, nickname, người nhận, gift_ready)', () => {
  it.each(PHASES)('người chơi, phase %s: không', (phase) => {
    for (const viewer of [an, outsider, guest]) {
      for (const p of playerPayloads(phase, viewer)) {
        expect(p).not.toContain('recipient')
        expect(p).not.toContain('reveal_order')
        // Người khác không được biết ai đã chuẩn bị quà
        expect(p).not.toMatch(/"ready"/)
      }
    }
  })

  it('quản trò: có đủ tên thật, nickname, thiệp, người nhận, tình trạng quà', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), null)
    expect(v.players).toHaveLength(4)
    for (const r of v.players) {
      expect(r.realName).toBeTruthy()
      expect(r.nickname).toBeTruthy()
      expect(r.wishes).toHaveLength(3)
      expect(r.recipient).not.toBeNull()
      expect(typeof r.giftReady).toBe('boolean')
    }
    expect(v.ready).toBe(1)
  })
})

describe('Quy tắc không được vi phạm', () => {
  it.each(['join', 'drawn'] as Phase[])(
    'phase %s: không phản hồi nào nối tên thật với nickname của người khác',
    (phase) => {
      for (const viewer of [an, outsider, guest]) {
        const sub = viewer.kind === 'user' ? viewer.sub : null
        for (const p of playerPayloads(phase, viewer)) {
          expect(leaksNameWithNickname(p, sub)).toBe(false)
        }
      }
    },
  )

  it('phép kiểm tra rò rỉ bắt được khi tên thật đi kèm nickname', () => {
    expect(leaksNameWithNickname(JSON.stringify({ x: [{ nickname: NICKS[2], realName: 'Chi' }] }), 'sub-0')).toBe(true)
  })

  it('phase revealed: tên thật hiện kèm nickname trên cây, nhưng vẫn không có ai tặng ai', () => {
    const t = treeView(game('revealed'), makePlayers('revealed'), an)
    expect(leaksNameWithNickname(JSON.stringify(t), 'sub-0')).toBe(true)
    expect(t.cards.find((c) => c.nickname === 'Sneaky Elf')?.realName).toBe('Dũng')
    for (const p of playerPayloads('revealed', an)) expect(p).not.toMatch(/giver|recipient/)
  })

  it('màn công bố theo reveal_order và không chứa ai tặng ai', () => {
    const cards = revealView(game('drawn'), makePlayers('drawn'))
    expect(cards.map((c) => c.realName)).toEqual(['Dũng', 'An', 'Bình', 'Chi'])
    expect(JSON.stringify(cards)).not.toMatch(/giver|recipient|id-/)
  })
})
