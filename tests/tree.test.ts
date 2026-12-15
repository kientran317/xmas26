import { describe, expect, it } from 'vitest'
import { shapeRows, starFill, starPercent } from '@/components/treeUtils'

const sizes = (n: number) => shapeRows(Array.from({ length: n }, (_, i) => i)).map((r) => r.length)

describe('Xếp thiệp trên cây', () => {
  it('17 thiệp xếp 1-2-3-3-4-4, 16 thiệp xếp 1-2-3-3-3-4', () => {
    expect(sizes(17)).toEqual([1, 2, 3, 3, 4, 4])
    expect(sizes(16)).toEqual([1, 2, 3, 3, 3, 4])
    expect(sizes(10)).toEqual([1, 2, 3, 4])
    expect(sizes(0)).toEqual([])
    expect(sizes(1)).toEqual([1])
  })

  it('mọi số thiệp tới 40: đủ thiệp, đúng thứ tự, tối đa 4 một hàng, hàng dưới không hẹp hơn hàng trên', () => {
    for (let n = 0; n <= 40; n++) {
      const rows = shapeRows(Array.from({ length: n }, (_, i) => i))
      expect(rows.flat()).toEqual(Array.from({ length: n }, (_, i) => i))
      for (let i = 0; i < rows.length; i++) {
        expect(rows[i].length).toBeGreaterThan(0)
        expect(rows[i].length).toBeLessThanOrEqual(4)
        if (i > 0) expect(rows[i].length).toBeGreaterThanOrEqual(rows[i - 1].length)
      }
    }
  })
})

describe('Ngôi sao sáng dần (mức Nhẹ)', () => {
  it('17 người rút lần lượt', () => {
    const seq = Array.from({ length: 17 }, (_, i) => starPercent(i + 1, 17))
    expect(seq).toEqual([1, 4, 7, 11, 16, 21, 26, 32, 39, 45, 52, 59, 67, 75, 83, 91, 100])
    expect(starPercent(0, 17)).toBe(0)
    expect(starPercent(0, 0)).toBe(0)
  })

  it('phần tô vàng: chưa ai rút thì 0, đã có người rút thì ít nhất 0,05, đủ người thì 1', () => {
    expect(starFill(0, 17)).toBe(0)
    expect(starFill(1, 17)).toBe(0.05)
    expect(starFill(17, 17)).toBe(1)
  })
})
