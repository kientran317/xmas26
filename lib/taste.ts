// Rút thiệp ưu tiên cùng gu: đọc gu từ thiệp của từng người (3 món quà và lưu ý),
// rồi trong nhiều vòng xáo ngẫu nhiên, giữ vòng có nhiều người tặng cùng gu với người nhận nhất.
// Chỉ ưu tiên, không bắt buộc: số lần xáo có giới hạn nên kết quả vẫn ngẫu nhiên,
// và không ai (kể cả quản trò) xem được kết quả.

import { cryptoRng, drawRing, type Rng } from './algo'

/** Mỗi gu kèm các từ khoá, viết thường, có dấu. So khớp nguyên từ. */
export const TASTE_WORDS: Record<string, readonly string[]> = {
  'ca-phe-tra': ['cà phê', 'cafe', 'coffee', 'coldbrew', 'cold brew', 'phin', 'arabica', 'robusta', 'trà', 'tea', 'matcha'],
  'ban-lam-viec': [
    'bàn làm việc', 'để bàn', 'đèn bàn', 'chuột', 'lót chuột', 'bàn phím', 'gác chân',
    'công thái học', 'đồng hồ', 'bút', 'sổ', 'sổ tay', 'văn phòng',
  ],
  'cong-nghe': ['sạc', 'cáp', 'pin', 'dock', 'tai nghe', 'bluetooth', 'loa', 'ps5', 'game', 'điện thoại', 'bàn phím', 'chuột'],
  'do-mac': [
    'áo', 'quần', 'balo', 'ba lô', 'túi', 'ví', 'size', 'găng tay', 'vớ', 'tất', 'mũ', 'nón',
    'khăn', 'giày', 'dép', 'kính',
  ],
  'cham-soc': [
    'kem', 'son', 'xịt khoáng', 'phấn', 'nến thơm', 'tinh dầu', 'dưỡng', 'mặt nạ', 'nước hoa',
    'sữa rửa mặt', 'skincare',
  ],
  'ngu-nghi': ['ngủ', 'gối', 'gối ôm', 'bịt mắt', 'chăn', 'mền', 'đèn ngủ', 'nến thơm'],
  'an-vat': ['đồ ăn', 'ăn vặt', 'kẹo', 'bánh', 'khô gà', 'khô bò', 'snack', 'socola', 'chocolate'],
  'binh-ly': ['bình nước', 'bình giữ nhiệt', 'ly', 'cốc', 'bình ủ', 'tumbler'],
  'doc-xem-choi': ['sách', 'phim', 'lưu niệm', 'đồ chơi', 'vẽ', 'cây', 'truyện', 'board game'],
}

const stripMarks = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wholeWord = (kw: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(kw)}(?![\\p{L}\\p{N}])`, 'u')

interface Matcher {
  taste: string
  accented: RegExp
  /** Chỉ dùng cho cụm nhiều tiếng: bỏ dấu một tiếng dễ trùng từ khác (ví, vì, vị). */
  plain: RegExp | null
}

const MATCHERS: Matcher[] = Object.entries(TASTE_WORDS).flatMap(([taste, words]) =>
  words.map((w) => ({
    taste,
    accented: wholeWord(w.normalize('NFC')),
    plain: w.includes(' ') ? wholeWord(stripMarks(w)) : null,
  })),
)

/** Các gu đọc được từ 3 món quà và lưu ý của một thiệp. */
export function tastesOf(wishes: readonly string[], note = ''): Set<string> {
  const text = [...wishes, note].join(' \n ').normalize('NFC').toLowerCase()
  const plain = stripMarks(text)
  const found = new Set<string>()
  for (const m of MATCHERS) {
    if (found.has(m.taste)) continue
    if (m.accented.test(text) || (m.plain && m.plain.test(plain))) found.add(m.taste)
  }
  return found
}

/** Điểm hợp gu giữa người tặng và người nhận: số gu chung. */
export function tasteScore(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let n = 0
  for (const t of a) if (b.has(t)) n++
  return n
}

/** Tổng điểm hợp gu của cả vòng tặng. */
export function ringTasteScore(
  ring: ReadonlyMap<string, string>,
  tastes: ReadonlyMap<string, ReadonlySet<string>>,
): number {
  const none = new Set<string>()
  let total = 0
  for (const [giver, recipient] of ring)
    total += tasteScore(tastes.get(giver) ?? none, tastes.get(recipient) ?? none)
  return total
}

/**
 * Số vòng xáo thử mỗi lần rút. Càng lớn càng gom sát theo gu, càng dễ đoán người tặng.
 * 40 vòng: số cặp cùng gu tăng rõ so với rút thường mà kết quả vẫn rất khác nhau giữa các lần rút.
 */
export const TASTE_TRIES = 40

/**
 * Rút thiệp ưu tiên cùng gu: xáo `tries` vòng ngẫu nhiên, giữ vòng có điểm hợp gu cao nhất.
 * Vòng nào cũng là một vòng duy nhất như drawRing.
 */
export function drawRingByTaste(
  ids: readonly string[],
  tastes: ReadonlyMap<string, ReadonlySet<string>>,
  rng: Rng = cryptoRng,
  tries = TASTE_TRIES,
): Map<string, string> {
  let best = drawRing(ids, rng)
  let bestScore = ringTasteScore(best, tastes)
  for (let i = 1; i < tries; i++) {
    const ring = drawRing(ids, rng)
    const score = ringTasteScore(ring, tastes)
    if (score > bestScore) {
      best = ring
      bestScore = score
    }
  }
  return best
}
