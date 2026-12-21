import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Retour } from '@/lib/admin/ecrans'

/* L'en-tête des écrans de l'admin : le retour à gauche, le logo (ou un bouton) à droite. */
export function EnteteAdmin({ retour, droite }: { retour: Retour; droite?: ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between gap-2 border-b border-bordure pr-3 pl-2">
      <Link href={retour.href} className="flex min-h-11 min-w-0 items-center gap-1.5 px-2 text-base text-texte-2 no-underline hover:text-white">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="m15 6-6 6 6 6" />
        </svg>
        {/* Un nom de service long tient sur deux lignes au plus. */}
        <span className="line-clamp-2 leading-tight">{retour.libelle}</span>
      </Link>
      {droite ?? (
        // eslint-disable-next-line @next/next/no-img-element -- logo statique
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto flex-none" />
      )}
    </header>
  )
}
