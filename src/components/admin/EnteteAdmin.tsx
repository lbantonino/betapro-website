import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Retour } from '@/lib/admin/ecrans'

/* L'en-tête des écrans de l'admin : le retour à gauche, le logo (ou un bouton) à droite. */
export function EnteteAdmin({ retour, droite }: { retour: Retour; droite?: ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-bordure pr-3 pl-2">
      <Link href={retour.href} className="flex min-h-11 items-center gap-1.5 px-2 text-base text-texte-2 no-underline hover:text-white">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
        {retour.libelle}
      </Link>
      {droite ?? (
        // eslint-disable-next-line @next/next/no-img-element -- logo statique
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto" />
      )}
    </header>
  )
}
