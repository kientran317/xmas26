import { redirect } from 'next/navigation'
import { getMe } from '@/lib/data'
import { Back } from '@/components/icons'
import { CardForm } from '@/components/CardForm'

export const metadata = { title: 'Thiệp của tôi · Cây thông đổi quà' }

export default async function Page() {
  const { me, game } = await getMe()
  if (!me || !game) redirect('/tham-gia')
  return (
    <main className="screen">
      <header style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <a className="back" href="/"><Back /> Cây thông</a>
        <h1 className="h-lg">Thiệp của tôi</h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <span className="nick-pill">{me.nickname}</span>
          <span className="muted-d">Quà khoảng {game.budget}</span>
        </div>
      </header>
      <CardForm
        wishes={me.wishes}
        note={me.note}
        locked={game.phase !== 'join'}
        hung={me.hung}
        cardRemoved={me.cardRemoved}
      />
    </main>
  )
}
