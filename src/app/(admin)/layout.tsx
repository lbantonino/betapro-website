import type { Metadata } from 'next'
import { classesPolices } from '@/lib/polices'
import '../globals.css'

/* Le troisième layout racine : l'admin, en français seulement. Jamais
   indexé, et aucun lien du site public n'y mène. */
export const metadata: Metadata = {
  title: 'Admin BetaPro',
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr-BE" className={classesPolices}>
      <body className="bg-noir text-texte font-texte antialiased">{children}</body>
    </html>
  )
}
