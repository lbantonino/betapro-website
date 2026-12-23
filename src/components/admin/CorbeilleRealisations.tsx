'use client'

import { conservationDepassee } from '@/lib/admin/conservation'
import { nomDepuisPublicId } from '@/lib/admin/noms'
import { FUSEAU } from '@/lib/temps'
import type { Photo } from '@/lib/photos/types'
import { urlImage } from '@/lib/photos/url'
import { AlerteListe, useActionListe, type ReponseListe } from './actionListe'

const JOURS_CORBEILLE = 30
const FORMAT_DATE = new Intl.DateTimeFormat('fr-BE', { timeZone: FUSEAU, day: 'numeric', month: 'long', year: 'numeric' })

/* La date où l'entretien mensuel effacera la photo pour de bon. */
function effaceeApres(corbeilleLe: string): string {
  const d = new Date(corbeilleLe)
  d.setUTCDate(d.getUTCDate() + JOURS_CORBEILLE)
  return FORMAT_DATE.format(d)
}

/* Les réalisations à la corbeille. maintenant : l'heure du serveur, pour la
   même borne de 30 jours que « Restaurer » côté serveur. gardees : les photos
   qu'un emplacement du site utilise encore (jamais effacées). */
export function CorbeilleRealisations({
  photos,
  restaurer,
  maintenant,
  gardees,
}: {
  photos: Photo[]
  restaurer: (nom: string) => Promise<ReponseListe>
  maintenant: Date
  gardees: string[]
}) {
  const { enCours, probleme, lancer } = useActionListe()
  const corbeille = photos.filter((p) => p.corbeilleLe)

  if (corbeille.length === 0) {
    return <p className="m-0 rounded-coin border border-dashed border-bordure-champ px-4 py-7 text-center text-[15px] text-texte">La corbeille est vide.</p>
  }

  return (
    <div className="flex flex-col gap-2.5 lg:gap-5">
      <AlerteListe probleme={probleme} />
      <div className="contents lg:grid lg:gap-4 xl:grid-cols-2 min-[103.75rem]:grid-cols-3">
        {corbeille.map((p) => {
          const nom = nomDepuisPublicId(p.publicId)
          const gardee = gardees.includes(p.publicId)
          const depassee = conservationDepassee(p.corbeilleLe!, maintenant)
          return (
            <div key={p.publicId} className="flex items-center gap-3 rounded-coin border border-dashed border-bordure-champ p-2 lg:gap-4 lg:p-3 lg:pr-4">
              <picture className="contents">
                <source
                  className="hidden"
                  media="(min-width: 1024px)"
                  srcSet={`${urlImage(p.publicId, { largeur: 128, hauteur: 96 })} 1x, ${urlImage(p.publicId, { largeur: 256, hauteur: 192 })} 2x`}
                />
                <img
                  src={urlImage(p.publicId, { largeur: 112, hauteur: 112 })}
                  alt=""
                  width={56}
                  height={56}
                  className="size-14 flex-none rounded-[4px] object-cover opacity-55 lg:h-24 lg:w-32"
                />
              </picture>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-white">{p.titre.fr}</span>
                {gardee && !depassee && <span className="text-[13px] leading-[1.35] text-[#969696]">Gardée tant qu&apos;elle sert de fond</span>}
                {!gardee && <span className="text-[13px] leading-[1.35] text-[#969696]">Effacée pour de bon après le {effaceeApres(p.corbeilleLe!)}</span>}
              </span>
              {/* Passé 30 jours, le serveur refuse : pas de bouton qui échouerait. */}
              {depassee ? (
                gardee ? (
                  <span className="max-w-[132px] flex-none text-right text-[13px] leading-[1.35] text-[#969696]">Gardée tant qu&apos;elle sert de fond</span>
                ) : (
                  <span className="max-w-[112px] flex-none text-right text-[13px] leading-[1.35] text-[#969696]">Ne peut plus être restaurée.</span>
                )
              ) : (
                <form action={restaurer.bind(null, nom) as unknown as () => Promise<void>} onSubmit={(e) => lancer(e, () => restaurer(nom))}>
                  <button
                    type="submit"
                    disabled={enCours}
                    className="min-h-11 flex-none cursor-pointer rounded-coin border border-texte bg-transparent px-3.5 text-[15px] font-medium text-white disabled:cursor-wait disabled:opacity-70 lg:enabled:hover:border-white"
                  >
                    Restaurer
                  </button>
                </form>
              )}
            </div>
          )
        })}
      </div>
      <p className="m-0 text-[13px] leading-[1.45] text-[#969696] lg:text-sm">
        Une photo supprimée quitte le site tout de suite. Vous pouvez la restaurer pendant 30 jours.
      </p>
    </div>
  )
}
