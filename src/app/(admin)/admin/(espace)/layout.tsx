import type { ReactNode } from 'react'
import { BarreAdmin } from '@/components/admin/BarreAdmin'
import { exigerSession } from '@/lib/admin/serveur'
import { deconnecterAction } from '../actions-acces'

/* L'espace de l'admin, une fois connecté : sur ordinateur, la colonne de
   navigation à gauche et l'écran à droite ; sur téléphone, l'écran seul.
   Au-delà de 1920 px, l'ensemble reste groupé au centre de l'écran.
   Next garde ce gabarit d'une page à l'autre sans le relancer : chaque page
   vérifie donc aussi la session elle-même. */
export default async function LayoutEspace({ children }: { children: ReactNode }) {
  const { personne } = await exigerSession()
  return (
    <div className="lg:mx-auto lg:grid lg:max-w-[1920px] lg:grid-cols-[264px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
      <BarreAdmin prenom={personne.prenom} email={personne.email} deconnecter={deconnecterAction} />
      <div id="contenu" tabIndex={-1} className="min-w-0 outline-none!">
        {children}
      </div>
    </div>
  )
}
