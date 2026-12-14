import { describe, expect, it } from 'vitest'
import {
  ADJECTIVES,
  CHARACTERS,
  capacity,
  drawRing,
  followsRing,
  isSingleRing,
  makeRevealOrder,
  packRows,
  pickNickname,
  pickSlot,
  removeFromRing,
  shuffle,
  splitNickname,
} from '@/lib/algo'
import { seededRng } from './helpers'

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)

describe('Rút thiệp: một vòng duy nhất', () => {
  it('mỗi người tặng đúng một người, mỗi thiệp có đúng một người tặng', () => {
    for (let n = 3; n <= 40; n++) {
      for (let seed = 0; seed < 25; seed++) {
        const ring = drawRing(ids(n), seededRng(seed * 1000 + n))
        expect(ring.size).toBe(n)
        expect(new Set(ring.values()).size).toBe(n)
        expect([...ring.values()].sort()).toEqual(ids(n).sort())
      }
    }
  })

  it('không ai tự tặng mình và không có cặp tặng qua lại', () => {
    for (let n = 3; n <= 40; n++) {
      for (let seed = 0; seed < 25; seed++) {
        const ring = drawRing(ids(n), seededRng(seed * 7 + n))
        for (const [giver, recipient] of ring) {
          expect(recipient).not.toBe(giver)
          expect(ring.get(recipient)).not.toBe(giver)
        }
        expect(isSingleRing(ring)).toBe(true)
      }
    }
  })

  it('dùng nguồn ngẫu nhiên mật mã khi không truyền rng', () => {
    const ring = drawRing(ids(10))
    expect(isSingleRing(ring)).toBe(true)
  })

  it('kết quả thay đổi theo lần rút (không cố định)', () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 30; seed++) {
      seen.add(JSON.stringify([...drawRing(ids(6), seededRng(seed))]))
    }
    expect(seen.size).toBeGreaterThan(10)
  })

  it('từ chối khi dưới 3 người hoặc danh sách trùng', () => {
    expect(() => drawRing(ids(2))).toThrow()
    expect(() => drawRing(['a', 'b', 'a'])).toThrow()
  })
})

describe('Thứ tự công bố', () => {
  it('là một hoán vị của người chơi và không đi theo vòng tặng', () => {
    for (let n = 3; n <= 20; n++) {
      for (let seed = 0; seed < 40; seed++) {
        const rng = seededRng(seed * 31 + n)
        const ring = drawRing(ids(n), rng)
        const order = makeRevealOrder(ids(n), ring, rng)
        expect([...order].sort()).toEqual(ids(n).sort())
        expect(followsRing(order, ring)).toBe(false)
      }
    }
  })

  it('vẫn phá thứ tự vòng khi nguồn ngẫu nhiên luôn trả về đúng thứ tự vòng', () => {
    const ring = new Map([['a', 'b'], ['b', 'c'], ['c', 'a']])
    const identity = () => 0 // shuffle với rng luôn 0 cho một thứ tự cố định
    const order = makeRevealOrder(['a', 'b', 'c'], ring, identity)
    expect(followsRing(order, ring)).toBe(false)
  })
})

describe('Gỡ người sau khi rút thiệp', () => {
  it('người tặng của người bị gỡ nhận người nhận của họ; chỉ một người đổi thiệp tặng', () => {
    for (let n = 4; n <= 20; n++) {
      const ring = drawRing(ids(n), seededRng(n))
      const removed = `p${n % 4}`
      const giver = [...ring].find(([, r]) => r === removed)![0]
      const next = removeFromRing(ring, removed)
      expect(next.size).toBe(n - 1)
      expect(next.has(removed)).toBe(false)
      expect(next.get(giver)).toBe(ring.get(removed))
      const changed = [...next].filter(([g, r]) => ring.get(g) !== r)
      expect(changed).toEqual([[giver, ring.get(removed)]])
      expect(isSingleRing(next)).toBe(true)
    }
  })
})

describe('Nickname', () => {
  it('kho 16 x 16, tính từ tối đa 10 ký tự, nhân vật tối đa 12 ký tự', () => {
    expect(ADJECTIVES.length).toBe(16)
    expect(CHARACTERS.length).toBe(16)
    for (const a of ADJECTIVES) expect(a.length).toBeLessThanOrEqual(10)
    for (const c of CHARACTERS) expect(c.length).toBeLessThanOrEqual(12)
  })

  it('không trùng cho tới khi hết kho', () => {
    const taken: string[] = []
    const rng = seededRng(42)
    for (let i = 0; i < 256; i++) {
      const n = pickNickname(taken, rng)
      expect(n).not.toBeNull()
      expect(taken).not.toContain(n)
      taken.push(n!)
    }
    expect(pickNickname(taken, rng)).toBeNull()
  })

  it('tách thành hai dòng: tính từ trên, nhân vật dưới', () => {
    expect(splitNickname('Sleepy Santa')).toEqual(['Sleepy', 'Santa'])
    expect(splitNickname('Chatty Candy Cane')).toEqual(['Chatty', 'Candy Cane'])
  })
})

describe('Vị trí trên cây', () => {
  it('chọn ô trống trong các hàng đang có, đầy thì mọc thêm hàng', () => {
    const rng = seededRng(3)
    const taken: number[] = []
    for (let i = 0; i < 30; i++) {
      const s = pickSlot(taken, rng)
      expect(taken).not.toContain(s)
      let rows = 1
      while (capacity(rows) <= taken.length) rows++
      expect(s).toBeLessThan(capacity(rows))
      taken.push(s)
    }
  })

  it('không theo thứ tự tham gia', () => {
    const orders = new Set<string>()
    for (let seed = 0; seed < 20; seed++) {
      const rng = seededRng(seed)
      const taken: number[] = []
      for (let i = 0; i < 6; i++) taken.push(pickSlot(taken, rng))
      orders.add(taken.join(','))
    }
    expect(orders.size).toBeGreaterThan(5)
  })

  it('xếp thành hàng 1, 2, 3, 4 không có ô trống', () => {
    expect(packRows([1, 2, 3, 4, 5, 6, 7]).map((r) => r.length)).toEqual([1, 2, 3, 1])
    expect(packRows(Array.from({ length: 10 }, (_, i) => i)).map((r) => r.length)).toEqual([1, 2, 3, 4])
    expect(packRows([])).toEqual([])
  })

  it('shuffle giữ nguyên phần tử', () => {
    expect(shuffle(ids(9), seededRng(1)).sort()).toEqual(ids(9).sort())
  })
})
