import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Backoffice | Viandas Corp',
}

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-carbon">{children}</div>
}
