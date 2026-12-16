'use client'

import { useId, useSyncExternalStore } from 'react'
import { METIERS, metierDepuisSlug, metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { Photo as PhotoSite } from '@/lib/photos/types'
import { Photo } from './Photo'
import { useVisionneuse, Visionneuse } from './Visionneuse'

/* Le filtre vit dans l'adresse (?metier=<slug>) : un lien vers les
   réalisations d'un métier se partage tel quel. On choisit le métier dans
   une liste déroulante sur téléphone, avec des étiquettes dès la tablette. */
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

export function Galerie({ langue, photos }: { langue: Langue; photos: PhotoSite[] }) {
  const t = TEXTES[langue].galerie
  const slug = useSyncExternalStore(sAbonner, slugDeLAdresse, aucunSlug)
  const filtre = slug ? metierDepuisSlug(slug, langue) : null
  const visionneuse = useVisionneuse()
  const idListe = useId()

  const metiers = METIERS.filter((m) => photos.some((photo) => photo.metier === m.id))
  const affichees = filtre ? photos.filter((photo) => photo.metier === filtre) : photos

  function choisir(metier: MetierId | null) {
    const url = new URL(window.location.href)
    if (metier) url.searchParams.set('metier', metierParId(metier).slug[langue])
    else url.searchParams.delete('metier')
    window.history.replaceState(null, '', url)
    window.dispatchEvent(new Event(CHANGEMENT_FILTRE))
  }

  const classeFiltre = (actif: boolean) =>
    `min-h-11 cursor-pointer rounded-coin border px-4 text-[15px] font-semibold transition-colors ${
      actif ? 'border-rouge bg-rouge text-white' : 'border-bordure text-texte-2 hover:border-white hover:text-white'
    }`

  return (
    <>
      {/* Sur téléphone, une liste déroulante plutôt que neuf étiquettes. */}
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

      <div role="group" aria-label={t.filtres} className="mb-12 hidden flex-wrap gap-2 md:flex">
        <button type="button" aria-pressed={!filtre} onClick={() => choisir(null)} className={classeFiltre(!filtre)}>
          {t.tout}
        </button>
        {metiers.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={filtre === m.id}
            onClick={() => choisir(m.id)}
            className={classeFiltre(filtre === m.id)}
          >
            {m.nom[langue]}
          </button>
        ))}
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {affichees.map((photo, i) => (
            <figure key={photo.publicId} className="relative m-0 aspect-[4/3] overflow-hidden rounded-coin">
              <button
                type="button"
                aria-label={`${t.agrandir} ${photo.titre[langue]}`}
                onClick={(e) => visionneuse.ouvrir(i, e.currentTarget)}
                className="group absolute inset-0 block h-full w-full cursor-zoom-in"
              >
                <Photo
                  publicId={photo.publicId}
                  alt=""
                  ratio={4 / 3}
                  largeurs={[400, 640, 960]}
                  sizes="(min-width: 1024px) 33vw, 50vw"
                  className="h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.15)] group-hover:[filter:grayscale(0)] motion-safe:group-hover:scale-[1.03]"
                />
              </button>
              <figcaption className="titre pointer-events-none absolute bottom-0 left-0 max-w-full rounded-tr-coin bg-noir px-4 py-2.5 text-[16px] leading-tight md:text-[20px]">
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
