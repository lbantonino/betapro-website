import Link from 'next/link'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { IconeFleche } from './Icones'
import { lienDevis } from './liens'

/* Le 9e carré des menus, après les 8 métiers : un carré rouge, une flèche
   en haut à droite et « Un autre projet ? » en bas, écrit comme le nom
   d'un métier (VignetteMetier). Il mène à la demande de devis. Sur le
   panneau Services devenu rouge avec la barre, il passe en noir. */
export function CarreAutreProjet({ langue, className = '' }: { langue: Langue; className?: string }) {
  return (
    <Link
      href={lienDevis(langue)}
      className={`flex flex-col justify-between bg-rouge p-3 no-underline transition-colors hover:bg-rouge-survol barre-rouge:bg-noir barre-rouge:hover:bg-surface ${className}`}
    >
      <IconeFleche className="size-5 self-end text-white" />
      <span className="titre text-[15px] leading-[1.05] tracking-[0.02em]">{TEXTES[langue].autreProjet.titre}</span>
    </Link>
  )
}
