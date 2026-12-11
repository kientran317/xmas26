import { NextResponse, type NextRequest } from 'next/server'
import { devLoginEnabled } from '@/lib/session'
import { getDb } from '@/lib/db'
import { joinGame, saveCard } from '@/lib/game'

// Chỉ để chạy thử trên máy: POST /auth/dev/seed?n=9 tạo n người chơi mẫu đã treo thiệp.
const NAMES = ['Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Linh', 'My', 'Nam', 'Oanh', 'Phúc', 'Quân']
const WISHES = [
  ['Cây để bàn dễ sống', 'Tất len ấm chân', 'Trà hoa cúc'],
  ['Hộp bánh quy bơ', 'Mứt trái cây', 'Cốc sứ thật to'],
  ['Gối kê cổ', 'Bịt mắt ngủ', 'Truyện tranh'],
  ['Boardgame nhỏ gọn', 'Lịch để bàn', 'Kẹo bạc hà'],
]

export async function POST(req: NextRequest) {
  if (!devLoginEnabled()) return new NextResponse('Not found', { status: 404 })
  const n = Math.min(Number(req.nextUrl.searchParams.get('n') || 9), NAMES.length)
  const db = await getDb()
  for (let i = 0; i < n; i++) {
    await joinGame(db, `dev:mau-${i}`, NAMES[i])
    await saveCard(db, `dev:mau-${i}`, WISHES[i % WISHES.length], i % 2 ? 'Mình thích tông màu ấm' : '')
  }
  return NextResponse.json({ ok: true, n })
}
