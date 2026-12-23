import type { Metadata } from 'next'
import { classesPolices } from '@/lib/polices'
import '../globals.css'

export const metadata: Metadata = {
  robots: process.env.INDEXATION === '1' ? undefined : { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl-BE" className={classesPolices}>
      <body className="site bg-fond text-texte font-texte antialiased">{children}</body>
    </html>
  )
}
