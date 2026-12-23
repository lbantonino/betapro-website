import Link from 'next/link'
import type { Retour } from '@/lib/admin/ecrans'
import { classeEntete, classeRetour } from './gabarits'

/* L'en-tête des écrans de l'admin : le retour à gauche, le logo à droite. Sur
   ordinateur, la colonne de navigation porte le logo et le menu : il ne reste
   que le retour vers une page. */
export function EnteteAdmin({ retour }: { retour: Retour }) {
  return (
    <header className={`${classeEntete} ${retour.cible === 'menu' ? 'lg:hidden' : ''}`}>
      <Link href={retour.href} className={`${classeRetour} min-w-0`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="m15 6-6 6 6 6" />
        </svg>
        {/* Un nom de service long tient sur deux lignes au plus. */}
        <span className="line-clamp-2 leading-tight">{retour.libelle}</span>
      </Link>
      {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
      <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto flex-none lg:hidden" />
    </header>
  )
}
