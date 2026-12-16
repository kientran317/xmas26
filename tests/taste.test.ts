import { describe, expect, it } from 'vitest'
import { drawRing, isSingleRing } from '@/lib/algo'
import { drawRingByTaste, ringTasteScore, tasteScore, tastesOf } from '@/lib/taste'
import { seededRng } from './helpers'

describe('Đọc gu từ thiệp', () => {
  it('nhận ra gu từ chữ có dấu', () => {
    expect(tastesOf(['Hạt cà phê Arabica'])).toContain('ca-phe-tra')
    expect(tastesOf(['Đèn bàn làm việc'])).toContain('ban-lam-viec')
    expect(tastesOf(['Kem dưỡng tay'])).toContain('cham-soc')
    expect(tastesOf(['Balo đi làm (cho nam)'])).toContain('do-mac')
    expect(tastesOf(['Cục sạc dự phòng'])).toContain('cong-nghe')
  })

  it('nhận ra cụm từ gõ không dấu', () => {
    expect(tastesOf(['ca phe sua da'])).toContain('ca-phe-tra')
    expect(tastesOf(['den ban lam viec'])).toContain('ban-lam-viec')
  })

  it('chỉ khớp nguyên từ, không khớp một phần của từ khác', () => {
    // "kem" không được khớp trong "kèm", "áo" không khớp trong "báo"
    expect(tastesOf(['Gửi kèm lời chúc', 'báo giấy'])).toEqual(new Set())
    // găng tay giữ nhiệt là đồ mặc, không phải bình ly
    expect(tastesOf(['Găng tay giữ nhiệt'])).toEqual(new Set(['do-mac']))
  })

  it('đọc cả lưu ý, thiệp trống thì không có gu', () => {
    expect(tastesOf([], 'Thích uống trà')).toContain('ca-phe-tra')
    expect(tastesOf(['', '', ''], '')).toEqual(new Set())
  })

  it('điểm hợp gu là số gu chung', () => {
    const a = new Set(['ca-phe-tra', 'ban-lam-viec'])
    expect(tasteScore(a, new Set(['ca-phe-tra', 'ban-lam-viec', 'do-mac']))).toBe(2)
    expect(tasteScore(a, new Set(['do-mac']))).toBe(0)
  })
})

/** 4 nhóm, mỗi nhóm 3 người cùng gu, khác hẳn nhóm khác. */
function groupedTastes() {
  const groups = ['ca-phe-tra', 'do-mac', 'cham-soc', 'cong-nghe']
  const tastes = new Map<string, Set<string>>()
  groups.forEach((g, gi) => {
    for (let k = 0; k < 3; k++) tastes.set(`p${gi * 3 + k}`, new Set([g]))
  })
  return tastes
}

describe('Rút thiệp ưu tiên cùng gu', () => {
  it('luôn ra một vòng duy nhất, với mọi số người', () => {
    for (let n = 3; n <= 25; n++) {
      const ids = Array.from({ length: n }, (_, i) => `p${i}`)
      const tastes = new Map(ids.map((id, i) => [id, new Set([`g${i % 3}`])]))
      for (let seed = 0; seed < 10; seed++) {
        const ring = drawRingByTaste(ids, tastes, seededRng(seed * 100 + n))
        expect(isSingleRing(ring)).toBe(true)
        for (const [g, r] of ring) expect(ring.get(r)).not.toBe(g)
      }
    }
  })

  it('vẫn chạy khi không ai có gu nhận ra được', () => {
    const ids = ['a', 'b', 'c', 'd']
    const ring = drawRingByTaste(ids, new Map(), seededRng(1))
    expect(isSingleRing(ring)).toBe(true)
  })

  it('nhiều cặp cùng gu hơn hẳn rút ngẫu nhiên thường', () => {
    const tastes = groupedTastes()
    const ids = [...tastes.keys()]
    let plain = 0
    let byTaste = 0
    const runs = 200
    for (let seed = 0; seed < runs; seed++) {
      plain += ringTasteScore(drawRing(ids, seededRng(seed)), tastes)
      byTaste += ringTasteScore(drawRingByTaste(ids, tastes, seededRng(seed)), tastes)
    }
    expect(byTaste / runs).toBeGreaterThan(plain / runs + 2)
  })

  it('chỉ ưu tiên, không bắt buộc: không phải lần nào cũng gom trọn từng nhóm', () => {
    // 12 người, 4 nhóm: tối đa 8 cặp cùng gu (mỗi nhóm phải có một cặp nối sang nhóm khác).
    const tastes = groupedTastes()
    const ids = [...tastes.keys()]
    const scores = Array.from({ length: 100 }, (_, seed) =>
      ringTasteScore(drawRingByTaste(ids, tastes, seededRng(seed)), tastes),
    )
    expect(scores.filter((s) => s === 8).length).toBeLessThan(50)
  })

  it('vẫn ngẫu nhiên: các lần rút ra vòng khác nhau', () => {
    const tastes = groupedTastes()
    const ids = [...tastes.keys()]
    const seen = new Set<string>()
    for (let seed = 0; seed < 30; seed++)
      seen.add(JSON.stringify([...drawRingByTaste(ids, tastes, seededRng(seed))]))
    expect(seen.size).toBeGreaterThan(25)
  })
})
