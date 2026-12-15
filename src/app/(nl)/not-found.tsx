import type { Metadata } from 'next'
import { PageIntrouvable } from '@/components/PageIntrouvable'

export const metadata: Metadata = {
  title: 'Page introuvable · Pagina niet gevonden · BetaPro',
  robots: { index: false, follow: false },
}

/* Les notFound() des pages (métier inconnu, galerie encore cachée). */
export default function Introuvable() {
  return <PageIntrouvable />
}
