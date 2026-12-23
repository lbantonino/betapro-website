'use client'

import { useId, useSyncExternalStore } from 'react'
import { METIERS, metierDepuisSlug, metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { MenuFiltre } from './MenuFiltre'
import { casesMosaique, type Case } from './mosaique'
import { Photo } from './Photo'
import { useVisionneuse, Visionneuse } from './Visionneuse'

/* Le filtre vit dans l'adresse (?metier=<slug>) : un lien vers les
   réalisations d'un métier se partage tel quel. On choisit le métier dans une
   liste déroulante : celle du téléphone, ou MenuFiltre dès la tablette. Les
   photos forment une mosaïque de tailles variées, dans le style de celle de
   l'accueil (casesMosaique). */
const CHANGEMENT_FILTRE = 'betapro:filtre'

function sAbonner(rappel: () => void) {
  window.addEventListener('popstate', rappel)
  window.addEventListener(CHANGEMENT_FILTRE, rappel)
  return () => {
    window.removeEventListener('popstate', rappel)
    window.removeEventListener(CHANGEMENT_FILTRE, rappel)
  }
}

const slugDeLAdresse = () => new URLSearchParams(window.location.search).get('metier')
const aucunSlug = () => null

const COLONNES = { 1: 'md:col-span-1', 2: 'md:col-span-2', 4: 'md:col-span-4' }
const classeCase = (c: Case) =>
  `${c.colonnesTelephone === 2 ? 'col-span-2' : 'col-span-1'} ${COLONNES[c.colonnes]} ${c.lignes === 2 ? 'row-span-2' : ''}`
const LARGEUR_ORDINATEUR = { 1: '25vw', 2: '50vw', 4: '100vw' }
const taillesPhoto = (c: Case) =>
  `(min-width: 768px) ${LARGEUR_ORDINATEUR[c.colonnes]}, ${c.colonnesTelephone === 2 ? '100vw' : '50vw'}`

export function Galerie({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue].galerie
  const slug = useSyncExternalStore(sAbonner, slugDeLAdresse, aucunSlug)
  const filtre = slug ? metierDepuisSlug(slug, langue) : null
  const visionneuse = useVisionneuse()
  const idListe = useId()

  const metiers = METIERS.filter((m) => photos.some((photo) => photo.metier === m.id))
  const affichees = filtre ? photos.filter((photo) => photo.metier === filtre) : photos
  const cases = casesMosaique(affichees.length)

  function choisir(metier: MetierId | null) {
    const url = new URL(window.location.href)
    if (metier) url.searchParams.set('metier', metierParId(metier).slug[langue])
    else url.searchParams.delete('metier')
    window.history.replaceState(null, '', url)
    window.dispatchEvent(new Event(CHANGEMENT_FILTRE))
  }

  return (
    <>
      {/* Sur téléphone, la liste du téléphone lui-même. */}
      <div className="mb-8 md:hidden">
        <label htmlFor={idListe} className="mb-2 block text-[15px] text-texte-2">
          {t.filtres}
        </label>
        <select
          id={idListe}
          value={filtre ?? ''}
          onChange={(e) => choisir(e.target.value ? (e.target.value as MetierId) : null)}
          className="champ min-h-[52px] font-semibold"
        >
          <option value="">{t.tout}</option>
          {metiers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom[langue]}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-10 hidden md:block lg:mb-12">
        <MenuFiltre
          libelle={t.filtres}
          options={[{ id: null, nom: t.tout }, ...metiers.map((m) => ({ id: m.id, nom: m.nom[langue] }))]}
          choisie={filtre}
          surChoix={choisir}
        />
      </div>

      {affichees.length === 0 ? (
        <div className="rounded-coin border border-bordure p-8 md:p-12">
          <p role="status" className="m-0 max-w-[560px] text-[17px] leading-[1.6]">
            {t.aucune}
          </p>
          <button
            type="button"
            onClick={() => choisir(null)}
            className="mt-6 text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px]"
          >
            {t.voirTout}
          </button>
        </div>
      ) : (
        /* « dense », pour le téléphone : quand la grande photo est au milieu
           du bloc, la petite d'après remonte à côté de la première. */
        <div className="grid grid-flow-dense auto-rows-[180px] grid-cols-2 gap-3 sm:gap-4 md:auto-rows-[220px] md:grid-cols-4 lg:auto-rows-[300px]">
          {affichees.map((photo, i) => (
            <figure key={photo.publicId} className={`relative m-0 overflow-hidden rounded-coin ${classeCase(cases[i])}`}>
              <button
                type="button"
                aria-label={`${t.agrandir} ${photo.titre[langue]}`}
                onClick={(e) => visionneuse.ouvrir(i, e.currentTarget)}
                className="group absolute inset-0 block h-full w-full cursor-zoom-in"
              >
                <Photo
                  publicId={photo.publicId}
                  alt=""
                  largeurs={cases[i].colonnes === 1 ? [400, 640, 960] : [640, 960, 1280, 1600]}
                  sizes={taillesPhoto(cases[i])}
                  className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.15)] group-hover:[filter:grayscale(0)] motion-safe:group-hover:scale-[1.03]"
                />
              </button>
              <figcaption className="titre pointer-events-none absolute bottom-0 left-0 max-w-full rounded-tr-coin bg-noir px-3 py-2 text-[16px] leading-tight lg:px-4 lg:py-2.5 lg:text-[20px]">
                {photo.titre[langue]}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {visionneuse.ouverte !== null && (
        <Visionneuse
          photos={affichees}
          indexDepart={visionneuse.ouverte}
          langue={langue}
          surFermer={visionneuse.fermer}
        />
      )}
    </>
  )
}
