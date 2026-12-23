'use client'

import Link from 'next/link'
import type { FormEvent } from 'react'
import { metierParId } from '@/content/metiers'
import type { EcranAdmin } from '@/lib/admin/ecrans'
import { nomDepuisPublicId } from '@/lib/admin/noms'
import { dansListe, photosVisibles, trierPhotos, type ListeOrdre } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { urlImage } from '@/lib/photos/url'
import { AlerteListe, useActionListe, type ReponseListe } from './actionListe'
import { classeCartePhoto, classeTexteCarte } from './gabarits'

export type { ReponseListe }
type Deplacer = (nom: string, sens: -1 | 1, vue: ListeOrdre) => Promise<ReponseListe>

const classeFleche = 'flex size-11 cursor-pointer items-center justify-center border-0 bg-transparent text-white disabled:cursor-default disabled:opacity-30'

function Fleche({
  haut,
  titre,
  nom,
  vue,
  desactivee,
  deplacer,
  lancer,
}: {
  haut: boolean
  titre: string
  nom: string
  vue: ListeOrdre
  desactivee: boolean
  deplacer: Deplacer
  lancer: (e: FormEvent, appel: () => Promise<ReponseListe>) => void
}) {
  const sens = haut ? -1 : 1
  /* Un petit formulaire : sans JavaScript, il appelle l'action tel quel ;
     avec JavaScript, lancer() l'appelle et affiche l'échec éventuel. */
  const action = deplacer.bind(null, nom, sens, vue) as unknown as () => Promise<void>
  return (
    <form action={action} onSubmit={(e) => lancer(e, () => deplacer(nom, sens, vue))}>
      <button type="submit" disabled={desactivee} aria-label={`${haut ? 'Monter' : 'Descendre'} « ${titre} »`} className={classeFleche}>
        {/* En grille, sur ordinateur, la liste se lit de gauche à droite : les flèches aussi. */}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="lg:-rotate-90">
          <path d={haut ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'} />
        </svg>
      </button>
    </form>
  )
}

/* Où d'autre la photo est montrée, vu depuis cette liste. */
function aussiSur(p: Photo, vue: ListeOrdre): string | null {
  if (vue.liste === 'galerie') return p.surService ? `Aussi sur : page ${metierParId(p.metier).nom.fr}` : null
  return p.surRealisations ? 'Aussi sur : galerie' : null
}

/* Une liste de réalisations d'un écran de page : la galerie ou « Nos réalisations
   en … ». Reçoit toutes les réalisations et garde celles de la liste, hors
   corbeille, dans l'ordre du site. demoVisibles : PHOTOS_DEMO, pour dire
   « Publiée » comme le site. */
export function LignesRealisations({
  photos,
  vue,
  ecran,
  deplacer,
  demoVisibles,
  vide,
}: {
  photos: Photo[]
  vue: ListeOrdre
  ecran: EcranAdmin
  deplacer: Deplacer
  demoVisibles: boolean
  vide: string
}) {
  const { enCours, probleme, lancer } = useActionListe()
  const liste = trierPhotos(photos.filter((p) => !p.corbeilleLe && dansListe(p, vue)))
  const visibles = new Set(photosVisibles(liste, { demoVisibles }).map((p) => p.publicId))

  return (
    <>
      <AlerteListe probleme={probleme} />
      {liste.length === 0 && (
        <p className="m-0 rounded-coin border border-dashed border-bordure-champ px-4 py-7 text-center text-[15px] text-texte">{vide}</p>
      )}
      <ul className="m-0 flex list-none flex-col gap-2 p-0 lg:grid lg:grid-cols-3 lg:gap-4 min-[103.75rem]:grid-cols-4">
        {liste.map((p, i) => {
          const nom = nomDepuisPublicId(p.publicId)
          const visible = visibles.has(p.publicId)
          const ailleurs = aussiSur(p, vue)
          return (
            <li key={p.publicId} className={`flex items-stretch gap-1 rounded-coin border border-bordure bg-surface py-2 pr-1 pl-2 lg:relative ${classeCartePhoto}`}>
              <Link href={`/admin/realisations/${nom}?retour=${ecran}`} className="flex min-w-0 flex-1 items-center gap-3 text-white no-underline lg:flex-col lg:items-stretch lg:gap-0 lg:focus-visible:-outline-offset-2!">
                <picture className="contents">
                  <source
                    className="hidden"
                    media="(min-width: 1024px)"
                    srcSet={`${urlImage(p.publicId, { largeur: 360, hauteur: 270 })} 1x, ${urlImage(p.publicId, { largeur: 720, hauteur: 540 })} 2x`}
                  />
                  <img
                    src={urlImage(p.publicId, { largeur: 144, hauteur: 144 })}
                    alt=""
                    width={72}
                    height={72}
                    loading={i < 12 ? undefined : 'lazy'}
                    className={`size-[72px] flex-none rounded-[4px] object-cover lg:aspect-[4/3] lg:h-auto lg:w-full lg:rounded-none ${visible ? '' : 'opacity-50'}`}
                  />
                </picture>
                <span className={`flex min-w-0 flex-col gap-1 lg:flex-1 ${classeTexteCarte}`}>
                  <span className="text-base leading-tight font-semibold lg:text-[17px]">{p.titre.fr}</span>
                  {vue.liste === 'galerie' && <span className="text-sm text-[#969696]">{metierParId(p.metier).nom.fr}</span>}
                  {ailleurs && <span className="text-sm text-[#969696]">{ailleurs}</span>}
                  <span className="flex gap-1.5 lg:mt-auto lg:pt-1">
                    <span
                      className={`rounded-[3px] border px-[7px] py-0.5 text-xs font-medium text-white ${visible ? 'border-bordure-champ' : 'border-[#5a5353] bg-bordure'}`}
                    >
                      {visible ? 'Publiée' : 'Masquée'}
                    </span>
                    {p.demo && <span className="rounded-[3px] border border-dashed border-[#5a5353] px-[7px] py-0.5 text-xs text-texte">Démo</span>}
                  </span>
                </span>
              </Link>
              <span className="flex flex-none flex-col justify-center lg:absolute lg:right-1.5 lg:bottom-1 lg:flex-row">
                <Fleche haut titre={p.titre.fr} nom={nom} vue={vue} desactivee={enCours || i === 0} deplacer={deplacer} lancer={lancer} />
                <Fleche haut={false} titre={p.titre.fr} nom={nom} vue={vue} desactivee={enCours || i === liste.length - 1} deplacer={deplacer} lancer={lancer} />
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
