import { NextResponse } from 'next/server'
import { getTree } from '@/lib/data'

// Cây thông cho trình duyệt tải lại định kỳ. Chỉ trả phần người xem được xem.
export async function GET() {
  const view = await getTree()
  return NextResponse.json(view, { headers: { 'cache-control': 'no-store' } })
}
