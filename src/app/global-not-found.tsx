import type { Metadata } from 'next'
import { PageIntrouvable } from '@/components/PageIntrouvable'
import { classesPolices } from '@/lib/polices'
import './globals.css'

export const metadata: Metadata = {
  title: 'Page introuvable · Pagina niet gevonden · BetaPro',
  robots: { index: false, follow: false },
}

/* Les adresses qui ne correspondent à aucune page. */
export default function GlobalNotFound() {
  return (
    <html lang="fr-BE" className={classesPolices}>
      <body className="site bg-fond text-texte font-texte antialiased">
        <PageIntrouvable />
      </body>
    </html>
  )
}
