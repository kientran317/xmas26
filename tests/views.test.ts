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
    drawn_at: null as Date | null,
    assignment_changed: false,
  }))
  if (phase !== 'join') {
    // Vòng: An -> Chi -> Dũng -> Bình -> An
    ps[0].recipient_id = 'id-2'
    ps[2].recipient_id = 'id-3'
    ps[3].recipient_id = 'id-1'
    ps[1].recipient_id = 'id-0'
    ps[2].gift_ready = true
    // Mặc định ai cũng đã mở thiệp mình tặng; test riêng cho người chưa mở ở cuối file.
    for (const p of ps) p.drawn_at = new Date('2026-12-16T09:00:00Z')
  }
  return ps
}

const game = (phase: Phase, revealStarted = false): GameRow => ({
  name: 'Giáng sinh team Product',
  budget: '350.000 đến 500.000 đ',
  phase,
  reveal_order: phase === 'join' ? [] : ['id-3', 'id-0', 'id-1', 'id-2'],
  reveal_started_at: revealStarted ? new Date('2026-12-20T10:00:00Z') : null,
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

  it('quản trò: có, trong danh sách thiệp riêng, xếp theo slot, không kèm tên', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), 'sub-0')
    expect(v.cards.map((c) => c.slot)).toEqual([0, 1, 3, 5])
    for (const c of v.cards) {
      expect(Object.keys(c).sort()).toEqual(['decoy', 'hung', 'nickname', 'note', 'slot', 'wishes'])
      expect(c.wishes).toHaveLength(3)
      expect(JSON.stringify(c)).not.toMatch(/An|Bình|Chi|Dũng/)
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

  it('quản trò: có, kèm tổng số người', () => {
    const ps = makePlayers('join')
    ps[3].card_hung_at = null
    const v = adminView(game('join'), ps, null)
    expect(v.hung).toBe(3)
    expect(v.joined).toBe(4)
  })
})

describe('Dòng 3: danh sách real_name theo bảng chữ cái, không kèm nickname', () => {
  it.each(PHASES)('người chơi, phase %s: có, theo bảng chữ cái', (phase) => {
    const v = treeView(game(phase), makePlayers(phase), an)
    expect(v.names).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })

  it.each(PHASES)('khách chưa đăng nhập, phase %s: không', (phase) => {
    expect(treeView(game(phase), makePlayers(phase), guest).names).toBeNull()
  })

  it('đã đăng nhập nhưng chưa tham gia: có ở mọi vòng', () => {
    expect(treeView(game('join'), makePlayers('join'), outsider).names).toHaveLength(4)
    expect(treeView(game('drawn'), makePlayers('drawn'), outsider).names).toHaveLength(4)
  })

  it('không có thiệp mẫu trong danh sách tên', () => {
    const ps = makePlayers('join')
    ps.push({ ...ps[1], id: 'id-mau', google_sub: 'mau:1', real_name: 'Thiệp mẫu 1', nickname: 'Mẫu', slot: 9 })
    expect(treeView(game('join'), ps, an).names).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })

  it('danh sách tên không cùng thứ tự với danh sách thiệp', () => {
    const v = treeView(game('drawn'), makePlayers('drawn'), an)
    // Thiệp xếp theo slot: Sunburnt(Bình), Sneaky(Dũng), Hungry(An), Chatty(Chi)
    expect(v.cards.map((c) => c.nickname)).toEqual([NICKS[1], NICKS[3], NICKS[0], NICKS[2]])
    expect(v.names).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })

  it('quản trò: có, chỉ tên, không kèm nickname hay trạng thái treo thiệp', () => {
    const v = adminView(game('join'), makePlayers('join'), null)
    expect(v.people.map((p) => p.realName)).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
    for (const p of v.people) expect(Object.keys(p).sort()).toEqual(['drawn', 'giftReady', 'isAdmin', 'realName'])
  })

  it('quản trò: danh sách tên và danh sách thiệp không chung id, không chung thứ tự', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), null)
    expect(v.people.map((p) => p.realName)).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
    expect(v.cards.map((c) => c.nickname)).toEqual([NICKS[1], NICKS[3], NICKS[0], NICKS[2]])
    expect(JSON.stringify(v)).not.toContain('id-')
  })

  it('quản trò: danh sách nickname có cả người chưa treo thiệp (để gỡ được), thiệp đã treo xếp trước', () => {
    const ps = makePlayers('join')
    ps[1].card_hung_at = null
    ps[1].wishes = null
    const v = adminView(game('join'), ps, null)
    expect(v.cards).toHaveLength(4)
    const last = v.cards[v.cards.length - 1]
    expect(last).toMatchObject({ nickname: ps[1].nickname, hung: false, wishes: [], note: '' })
    expect(v.cards.slice(0, 3).every((c) => c.hung && c.wishes.length === 3)).toBe(true)
    for (const c of v.cards) expect(Object.keys(c).sort()).toEqual(['decoy', 'hung', 'nickname', 'note', 'slot', 'wishes'])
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

  it('quản trò: có, qua trang người chơi như mọi người; bảng quản trò chỉ đánh dấu tên mình', () => {
    const ps = makePlayers('join')
    expect(myCardView(game('join'), ps[0]).nickname).toBe('Hungry Star')
    const v = adminView(game('join'), ps, 'sub-0')
    expect(v.people.find((p) => p.isAdmin)?.realName).toBe('An')
  })
})

describe('Dòng 5: thiệp mình tặng (nickname và thiệp người nhận)', () => {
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

  it('quản trò: chỉ thiệp chính mình tặng, bảng quản trò không có ai tặng ai', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), 'sub-0')
    expect(JSON.stringify(v)).not.toMatch(/recipient|giver/)
  })
})

describe('Dòng 6: ai tặng mình', () => {
  it.each(PHASES)('người chơi, phase %s: không lộ mã; tên người tặng chỉ có trên cây khi revealed', (phase) => {
    for (const p of playerPayloads(phase, an)) {
      if (phase !== 'revealed') expect(p).not.toContain('santa')
      // Bình (Sunburnt Snowman) tặng An. Không payload nào được nối Bình với An.
      expect(p).not.toMatch(/giver/i)
      expect(p).not.toContain('id-1')
      expect(p).not.toContain('sub-1')
    }
    // Thiệp bạn tặng chỉ nói An tặng ai, không nói ai tặng An
    const ps = makePlayers(phase)
    const a = assignmentView(game(phase), ps[0], ps)
    if (a) expect(a.nickname).not.toBe('Sunburnt Snowman')
  })

  it('quản trò: không', () => {
    const v = JSON.stringify(adminView(game('drawn'), makePlayers('drawn'), 'sub-0'))
    expect(v).not.toMatch(/giver|recipient/)
  })
})

describe('Dòng 7: tình trạng chuẩn bị quà theo tên', () => {
  it.each(PHASES)('người chơi, phase %s: không', (phase) => {
    for (const viewer of [an, outsider, guest]) {
      for (const p of playerPayloads(phase, viewer)) {
        expect(p).not.toContain('recipient')
        expect(p).not.toContain('reveal_order')
        // Người khác không được biết ai đã gói quà: chỉ có con số tổng (round2.ready), không theo người
        expect(p).not.toMatch(/"ready":\s*(true|false)/)
        expect(p).not.toContain('gift_ready')
        expect(p).not.toContain('drawn_at')
      }
    }
  })

  it('quản trò: có, theo tên, từ khi rút thiệp', () => {
    const v = adminView(game('drawn'), makePlayers('drawn'), null)
    expect(v.people.filter((p) => p.giftReady).map((p) => p.realName)).toEqual(['Chi'])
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

  it.each(PHASES)('phase %s: bảng quản trò cũng không nối tên thật với nickname của ai', (phase) => {
    const v = JSON.stringify(adminView(game(phase), makePlayers(phase), 'sub-0'))
    expect(leaksNameWithNickname(v, null)).toBe(false)
  })

  it('phép kiểm tra rò rỉ bắt được khi tên thật đi kèm nickname', () => {
    expect(leaksNameWithNickname(JSON.stringify({ x: [{ nickname: NICKS[2], realName: 'Chi' }] }), 'sub-0')).toBe(true)
  })

  it('phase revealed: thiệp trên cây có tên thật và Santa, chỉ cho người trong cuộc chơi', () => {
    const t = treeView(game('revealed'), makePlayers('revealed'), an)
    expect(leaksNameWithNickname(JSON.stringify(t), 'sub-0')).toBe(true)
    expect(t.cards.find((c) => c.nickname === 'Sneaky Elf')?.realName).toBe('Dũng')
    expect(Object.fromEntries(t.cards.map((c) => [c.realName, c.santa]))).toEqual({ Chi: 'An', Dũng: 'Chi', Bình: 'Dũng', An: 'Bình' })
    for (const p of playerPayloads('revealed', an)) expect(p).not.toMatch(/giver|recipient/)
    // Quản trò không chơi cũng xem được; tài khoản lạ và khách thì không.
    const admin: Viewer = { kind: 'user', sub: 'sub-x', admin: true }
    expect(treeView(game('revealed'), makePlayers('revealed'), admin).cards.every((c) => c.santa)).toBe(true)
    for (const v of [outsider, guest])
      expect(JSON.stringify(treeView(game('revealed'), makePlayers('revealed'), v))).not.toContain('santa')
  })

  it('màn công bố trống khi chưa bấm mở, kể cả với quản trò', () => {
    expect(revealView(game('join'), makePlayers('join'))).toBeNull()
    expect(revealView(game('drawn'), makePlayers('drawn'))).toBeNull()
  })

  it('mốc mở màn công bố hiện cho mọi người', () => {
    expect(treeView(game('drawn', true), makePlayers('drawn'), guest).game.revealStartedAt).toBe('2026-12-20T10:00:00.000Z')
    expect(treeView(game('drawn'), makePlayers('drawn'), an).game.revealStartedAt).toBeNull()
  })

  // Vòng: An -> Chi -> Dũng -> Bình -> An. id-3 là Dũng, id-2 là Chi, id-1 là Bình.
  const at = (...log: string[]) => revealView({ ...game('drawn', true), reveal_log: log }, makePlayers('drawn'))!

  it('màn tặng quà chỉ trả phần đã lật tới, theo cả hai cách lật', () => {
    const shape = (...log: string[]) => at(...log).cards.map((c) => [c.nickname, c.realName, c.santa])
    expect(shape('open:id-3')).toEqual([['Sneaky Elf', null, null]])
    expect(shape('open:id-3', 'name:id-3')).toEqual([['Sneaky Elf', 'Dũng', null]])
    const done = ['open:id-3', 'name:id-3', 'santa:id-3']
    expect(shape(...done)).toEqual([['Sneaky Elf', 'Dũng', 'Chi']])
    expect(shape(...done, 'chain:id-2')).toEqual([['Sneaky Elf', 'Dũng', 'Chi'], ['Chatty Candy Cane', 'Chi', null]])
    expect(shape(...done, 'open:id-1')).toEqual([['Sneaky Elf', 'Dũng', 'Chi'], ['Sunburnt Snowman', null, null]])
    // Danh sách tên xếp theo bảng chữ cái, không theo vòng; không lộ id.
    expect(at('open:id-3').names).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
    expect(at(...done).pairs).toBeNull()
    expect(JSON.stringify(at(...done, 'end'))).not.toMatch(/giver|recipient|id-|sub-/)
  })

  it('từ lúc bắt đầu tặng quà, cây có đủ quà của mọi người; trước đó chỉ tính người đã gói', () => {
    const players = makePlayers('drawn').map((p, i) => ({ ...p, gift_ready: i === 0 }))
    const ready = (g: ReturnType<typeof game>) => treeView(g, players, { kind: 'guest' }).round2!.ready
    expect(ready(game('drawn'))).toBe(1)
    expect(ready(game('drawn', true))).toBe(4)
    expect(ready(game('revealed'))).toBe(4)
    // Bảng quản trò vẫn đếm đúng số người đã bấm Đã gói quà.
    expect(adminView(game('drawn', true), players, null).ready).toBe(1)
  })

  it('màn kết có đủ ai tặng ai, kể cả khi hiện tên từ xa mà không lật', () => {
    const pairs = [
      { realName: 'Dũng', santa: 'Chi' },
      { realName: 'Chi', santa: 'An' },
      { realName: 'An', santa: 'Bình' },
      { realName: 'Bình', santa: 'Dũng' },
    ]
    expect(at('open:id-3', 'end').pairs).toEqual(pairs)
    const v = revealView(game('revealed'), makePlayers('revealed'))!
    expect(v.pairs).toEqual(pairs)
    expect(v.cards).toHaveLength(4)
  })

  it('trang người chơi không có người tặng trước khi hiện tên, kể cả khi đang lật', () => {
    for (const g of [game('join'), game('drawn'), { ...game('drawn', true), reveal_log: ['open:id-3', 'name:id-3', 'santa:id-3'] }]) {
      const ps = makePlayers(g.phase)
      const out = JSON.stringify([treeView(g, ps, an), assignmentView(g, ps[0], ps), myCardView(g, ps[0])])
      expect(out).not.toMatch(/santa"|giver|recipient|reveal_log/)
    }
  })
})

describe('Lối vào trang quản trò chỉ hiện cho quản trò', () => {
  const withAdmin = (phase: Phase): GameRow => ({ ...game(phase), admin_sub: 'sub-0' })

  it.each(PHASES)('phase %s: khách và người chơi khác không thấy, không lộ admin_sub', (phase) => {
    for (const viewer of [guest, outsider, { kind: 'user', sub: 'sub-1' } as Viewer]) {
      const v = treeView(withAdmin(phase), makePlayers(phase), viewer)
      expect(v.adminLink).toBeUndefined()
      expect(JSON.stringify(v)).not.toMatch(/admin_sub|adminLink|quan-tro/)
    }
  })

  it('tài khoản đã được ghi nhớ là quản trò thấy, kể cả khi đăng nhập như người chơi', () => {
    expect(treeView(withAdmin('join'), makePlayers('join'), an).adminLink).toBe(true)
    expect(JSON.stringify(treeView(withAdmin('join'), makePlayers('join'), an))).not.toContain('admin_sub')
  })

  it('phiên quản trò còn hạn cũng thấy, trước khi kịp ghi nhớ', () => {
    const v = treeView(game('join'), makePlayers('join'), { kind: 'user', sub: 'sub-x', admin: true })
    expect(v.adminLink).toBe(true)
  })
})

describe('Vòng 2: mở thiệp mình tặng, số đếm', () => {
  const notOpened = () => {
    const ps = makePlayers('drawn')
    ps[0].drawn_at = null // An chưa mở thiệp
    return ps
  }

  it('chưa mở thì không có thiệp được gán, cả trên cây lẫn trang thiệp bạn tặng', () => {
    const ps = notOpened()
    const t = treeView(game('drawn'), ps, an)
    expect(t.cards.some((c) => c.assigned)).toBe(false)
    expect(assignmentView(game('drawn'), ps[0], ps)).toBeNull()
    expect(t.me?.drawn).toBe(false)
  })

  it('đã mở thì có', () => {
    const ps = makePlayers('drawn')
    const t = treeView(game('drawn'), ps, an)
    expect(t.cards.filter((c) => c.assigned).map((c) => c.nickname)).toEqual(['Chatty Candy Cane'])
    expect(assignmentView(game('drawn'), ps[0], ps)?.nickname).toBe('Chatty Candy Cane')
    expect(t.me?.drawn).toBe(true)
  })

  it('Vòng 3: thiệp bạn tặng hiện luôn dù chưa mở', () => {
    const ps = makePlayers('revealed')
    ps[0].drawn_at = null
    expect(assignmentView(game('revealed'), ps[0], ps)?.nickname).toBe('Chatty Candy Cane')
  })

  it('số đếm chỉ tính người chơi thật, ai cũng thấy, giai đoạn 1 thì không có', () => {
    const ps = notOpened()
    ps.push({ ...ps[1], id: 'id-mau', google_sub: 'mau:1', nickname: 'Mẫu', slot: 9, drawn_at: new Date(), gift_ready: true })
    for (const viewer of [guest, an, outsider]) {
      expect(treeView(game('drawn'), ps, viewer).round2).toEqual({ total: 4, drawn: 3, ready: 1 })
    }
    expect(treeView(game('join'), makePlayers('join'), an).round2).toBeNull()
  })

  it('thiệp bị đổi thì người chơi được báo để mở lại', () => {
    const ps = notOpened()
    ps[0].assignment_changed = true
    expect(treeView(game('drawn'), ps, an).me?.assignmentChanged).toBe(true)
  })

  it('quản trò thấy ai đã mở thiệp theo tên, vẫn không kèm nickname', () => {
    const v = adminView(game('drawn'), notOpened(), null)
    expect(v.people.filter((p) => !p.drawn).map((p) => p.realName)).toEqual(['An'])
    expect(v.drawn).toBe(3)
    expect(JSON.stringify(v.people)).not.toMatch(/Hungry|Sunburnt|Chatty|Sneaky/)
  })
})
