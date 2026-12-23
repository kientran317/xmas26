import { redirect } from 'next/navigation'
import { getAdminData } from '@/lib/data'
import { RevealScreen } from '@/components/RevealScreen'

export const metadata = { title: 'Bắt đầu tặng quà · Secret Santa' }

export default async function Page() {
  const data = await getAdminData()
  if (!data) redirect('/quan-tro')
  if (data.board.game.phase === 'join') {
    return (
      <main className="screen" style={{ justifyContent: 'center' }}>
        <div className="info">
          <strong>Chưa rút thiệp</strong>
          <span className="muted-d">Bắt đầu tặng quà được sau khi rút thiệp.</span>
        </div>
        <a className="btn" href="/quan-tro">Về bảng quản trò</a>
      </main>
    )
  }
  return <RevealScreen initial={data.reveal} total={data.board.joined} revealed={data.board.game.phase === 'revealed'} />
}
