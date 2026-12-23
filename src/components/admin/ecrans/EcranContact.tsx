import Link from 'next/link'
import type { CleImage } from '@/content/images'
import { retourVers } from '@/lib/admin/ecrans'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { LignePhotoFixe } from '../LignePhotoFixe'
import { SectionAdmin } from '../SectionAdmin'
import { CadreEcran } from './CadreEcran'

/* La page Contact : sa photo du haut et « Être rappelé » ; les coordonnées ont leur écran. */
export function EcranContact({ choix }: { choix: Partial<Record<CleImage, ChoixPhoto>> }) {
  return (
    <CadreEcran retour={retourVers('menu', 'menu')} titre="Contact">
      <SectionAdmin titre="Haut de page">
        <LignePhotoFixe cle="contact" choix={choix.contact} ecran="contact" large />
      </SectionAdmin>
      <SectionAdmin titre="Être rappelé">
        <LignePhotoFixe cle="rappel" choix={choix.rappel} ecran="contact" large />
      </SectionAdmin>
      <Link href="/admin/coordonnees?retour=contact" className="text-[15px] text-texte underline underline-offset-2 hover:text-white">
        Les coordonnées affichées se changent dans Mes coordonnées ›
      </Link>
    </CadreEcran>
  )
}
