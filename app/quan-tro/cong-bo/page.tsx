import { redirect } from 'next/navigation'
import { getAdminData } from '@/lib/data'
import { RevealScreen } from '@/components/RevealScreen'

export const metadata = { title: 'Secret Santa | Tặng quà' }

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
  const { cards, people, game } = data.board
  const tags = cards.filter((c) => !c.decoy).map(({ slot, nickname }) => ({ slot, nickname })).sort((a, b) => a.slot - b.slot)
  return (
    <RevealScreen initial={data.reveal} tags={tags} names={people.map((p) => p.realName)} revealed={game.phase === 'revealed'} />
  )
}
