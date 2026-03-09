import type { Metadata, Viewport } from 'next'
import { BottomNav } from '@/components/app/BottomNav'

export const metadata: Metadata = {
  title: 'Mis Viandas',
  description: 'Pedí tu vianda',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-carbon">
      {children}
      <BottomNav />
    </div>
  )
}
