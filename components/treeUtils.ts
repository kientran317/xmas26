// Hàm dùng ở trình duyệt cho cây thông (lib/algo.ts dùng node:crypto nên không nhập được).

/**
 * Xếp thiệp thành hình cây: hàng trên ít, hàng dưới nhiều, tối đa maxCols thiệp một hàng
 * (điện thoại 375px: 4 thiệp vừa khít, không gãy chữ). Hàng dưới không hẹp hơn hàng trên.
 * 17 thiệp: 1-2-3-3-4-4.
 */
export function shapeRows<T>(items: T[], maxCols = 4): T[][] {
  const n = items.length
  if (n === 0) return []
  // Số hàng ít nhất để chứa đủ: hàng thứ i chứa tối đa min(i, maxCols).
  const sizes: number[] = []
  let cap = 0
  while (cap < n) {
    const s = Math.min(sizes.length + 1, maxCols)
    sizes.push(s)
    cap += s
  }
  // Bớt dần chỗ thừa: mỗi lần bớt 1 ở hàng cao nhất trong các hàng rộng nhất, nên vẫn giữ hình cây.
  for (let extra = cap - n; extra > 0; extra--) {
    const max = Math.max(...sizes)
    sizes[sizes.indexOf(max)]--
  }
  const rows: T[][] = []
  let i = 0
  for (const s of sizes) {
    rows.push(items.slice(i, i + s))
    i += s
  }
  return rows
}

/** Ngôi sao mức Nhẹ: độ sáng = (đã mở ÷ tổng)^1,5, dồn về những người cuối. */
export function starBrightness(drawn: number, total: number): number {
  if (total <= 0 || drawn <= 0) return 0
  return Math.pow(Math.min(drawn, total) / total, 1.5)
}

/** Số % hiện cạnh ngôi sao: đã có người mở thì ít nhất 1%. */
export function starPercent(drawn: number, total: number): number {
  const b = starBrightness(drawn, total)
  return b === 0 ? 0 : Math.max(1, Math.round(b * 100))
}

/** Phần ngôi sao tô vàng (0 tới 1): đã có người mở thì ít nhất 0,05 để thấy sao nhích lên. */
export function starFill(drawn: number, total: number): number {
  const b = starBrightness(drawn, total)
  return b === 0 ? 0 : Math.max(0.05, b)
}

export function splitNick(nickname: string): [string, string] {
  const i = nickname.indexOf(' ')
  return i < 0 ? [nickname, ''] : [nickname.slice(0, i), nickname.slice(i + 1)]
}

/** Xáo ngẫu nhiên (chỉ để trang trí ở trình duyệt, không dùng cho việc chia thiệp). */
export function shuffleLocal<T>(items: readonly T[]): T[] {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
