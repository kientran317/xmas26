// Bản dùng ở trình duyệt của packRows/splitNickname (lib/algo.ts dùng node:crypto nên không nhập được).
export function packRowsClient<T>(items: T[]): T[][] {
  const rows: T[][] = []
  let i = 0
  let len = 1
  while (i < items.length) {
    rows.push(items.slice(i, i + len))
    i += len
    len++
  }
  return rows
}

export function splitNick(nickname: string): [string, string] {
  const i = nickname.indexOf(' ')
  return i < 0 ? [nickname, ''] : [nickname.slice(0, i), nickname.slice(i + 1)]
}
