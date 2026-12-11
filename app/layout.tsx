import type { Metadata, Viewport } from 'next'
import { Baloo_2, Be_Vietnam_Pro, Mali } from 'next/font/google'
import './globals.css'

const baloo = Baloo_2({ weight: ['700', '800'], subsets: ['latin', 'vietnamese'], variable: '--f-baloo' })
const vietnam = Be_Vietnam_Pro({
  weight: ['400', '500', '600'],
  subsets: ['latin', 'vietnamese'],
  variable: '--f-vietnam',
})
const mali = Mali({ weight: ['500', '600'], subsets: ['latin', 'vietnamese'], variable: '--f-mali' })

export const metadata: Metadata = {
  title: 'Cây thông đổi quà',
  description: 'Đổi quà Giáng sinh ẩn danh cho team.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#0E3B2E', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${baloo.variable} ${vietnam.variable} ${mali.variable}`}>
      <body>{children}</body>
    </html>
  )
}
