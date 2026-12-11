import { createPgliteDb, migrate, type Db } from '@/lib/db'
import type { Rng } from '@/lib/algo'

export async function freshDb(): Promise<Db> {
  const db = await createPgliteDb()
  await migrate(db)
  return db
}

/** Nguồn ngẫu nhiên có hạt giống, để test lặp lại được. */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0
  return (n: number) => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return Math.floor(r * n)
  }
}
