import { redirect } from 'next/navigation'
import { getAdminData } from '@/lib/data'
import { RevealScreen } from '@/components/RevealScreen'

export const metadata = { title: 'Màn công bố · Cây thông đổi quà' }

export default async function Page() {
  const data = await getAdminData()
  if (!data) redirect('/quan-tro')
  if (data.board.game.phase === 'join') {
    return (
      <main className="screen" style={{ justifyContent: 'center' }}>
        <div className="info">
          <strong>Chưa rút thăm</strong>
          <span className="muted-d">Màn công bố mở được sau khi rút thăm.</span>
        </div>
        <a className="btn" href="/quan-tro">Về bảng quản trò</a>
      </main>
    )
  }
  return <RevealScreen cards={data.reveal} revealed={data.board.game.phase === 'revealed'} />
}
