import Link from 'next/link'
import { ListeRealisations } from '@/components/admin/ListeRealisations'
import { estMetier } from '@/content/metiers'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees } from '@/lib/photos/selection'
import { lireChoix } from '@/lib/photosSite/choix'
import { publicIdsUtilises } from '@/lib/photosSite/emplacements'
import { stockageParDefaut } from '@/lib/stockage'
import { deplacerAction, restaurerAction } from '../actions-realisations'

/* Lue à neuf à chaque visite ; le filtre est dans l'adresse (?metier=…). */
export default async function PageRealisations({ searchParams }: { searchParams: Promise<{ metier?: string | string[] }> }) {
  await exigerSession()
  const { metier } = await searchParams
  const filtre = typeof metier === 'string' && estMetier(metier) ? metier : null
  const espace = espaceAdmin()
  const photos = await chercherRealisations(espace)
  /* Les photos qu'un emplacement du site utilise encore, lues à l'instant ; une lecture qui échoue n'en garde aucune. */
  let gardees: string[] = []
  try {
    gardees = [...publicIdsUtilises(await lireChoix(stockageParDefaut(espace.magasin)))]
  } catch (e) {
    console.error('Les photos du site ne peuvent pas être lues.', e)
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col">
      <header className="flex h-16 items-center justify-between border-b border-bordure pr-3 pl-2">
        <Link href="/admin" className="flex min-h-11 items-center gap-1.5 px-2 text-base text-texte-2 no-underline hover:text-white">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
          Accueil
        </Link>
        <Link href="/admin/ajouter" className="flex min-h-11 items-center gap-1.5 rounded-coin bg-rouge px-3.5 text-[15px] font-semibold text-white no-underline">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Ajouter
        </Link>
      </header>
      <ListeRealisations
        photos={photos}
        filtre={filtre}
        actions={{ deplacer: deplacerAction, restaurer: restaurerAction }}
        demoVisibles={photosDemoAffichees()}
        maintenant={new Date()}
        gardees={gardees}
      />
    </div>
  )
}
