import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Retour } from '@/lib/admin/ecrans'
import { EnteteAdmin } from '../EnteteAdmin'
import { classeEcran } from '../gabarits'
import { Selon } from '../Selon'

/* Le cadre d'un écran de page : en-tête avec retour, titre de la page, puis ses sections. */
export function CadreEcran({ retour, titre, children }: { retour: Retour; titre: string; children: ReactNode }) {
  return (
    <div className={classeEcran}>
      <EnteteAdmin retour={retour} />
      <main className="flex flex-col gap-[26px] px-5 pt-6 pb-9 lg:gap-14 lg:p-0">
        <div className="flex flex-col gap-1.5">
          <h1 className="titre m-0 text-[34px] leading-[1.05] lg:text-[44px]">{titre}</h1>
          <p className="m-0 text-[15px] leading-[1.45] text-texte lg:text-base">
            <Selon telephone="Touchez" ordinateur="Cliquez sur" /> une photo pour la changer.
          </p>
        </div>
        {children}
      </main>
    </div>
  )
}

/* Le bouton « Ajouter » d'une section de réalisations. Sur ordinateur, le rouge
   est déjà pris par « Ajouter des réalisations », dans la colonne. */
export function BoutonAjouter({ href }: { href: string }) {
  return (
    <Link href={href} className="flex min-h-11 flex-none items-center gap-1.5 rounded-coin bg-rouge px-3.5 text-[15px] font-semibold text-white no-underline lg:border lg:border-bordure-champ lg:bg-transparent lg:hover:border-white">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Ajouter
    </Link>
  )
}

export const classeCarte =
  'flex min-h-[72px] items-center gap-3 rounded-coin border border-bordure bg-surface py-2 pr-2.5 pl-2 text-white no-underline'

export function Fleche({ className = '' }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#969696" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`flex-none ${className}`}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}

export const INDISPONIBLE = 'Impossible de charger les photos pour l’instant.'

/* À la place d'une photo fixe quand les photos du site n'ont pas pu être lues. */
export function PhotoIndisponible() {
  return <p className="m-0 rounded-coin border border-bordure bg-surface px-4 py-4 text-[15px] text-texte-2">{INDISPONIBLE}</p>
}

export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`
