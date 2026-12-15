import { getTree } from '@/lib/data'
import { Home } from '@/components/Home'

export default async function Page({ searchParams }: { searchParams: Promise<{ 'da-treo'?: string; 'da-goi'?: string }> }) {
  const [view, sp] = await Promise.all([getTree(), searchParams])
  return <Home initial={view} justHung={sp['da-treo'] === '1'} justWrapped={sp['da-goi'] === '1'} />
}
