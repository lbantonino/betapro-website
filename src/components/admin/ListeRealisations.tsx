'use client'

import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'
import { metierParId, type MetierId } from '@/content/metiers'
import { FUSEAU } from '@/lib/temps'
import { conservationDepassee } from '@/lib/admin/conservation'
import { nomDepuisPublicId } from '@/lib/admin/noms'
import type { ResultatAdmin } from '@/lib/admin/realisations'
import { photosVisibles, trierPhotos, type ListeOrdre } from '@/lib/photos/selection'
import type { Photo } from '@/lib/photos/types'
import { urlImage } from '@/lib/photos/url'
import { FiltreMetier } from './FiltreMetier'

export type ActionsListe = {
  deplacer(nom: string, sens: -1 | 1, vue: ListeOrdre): Promise<Reponse>
  restaurer(nom: string): Promise<Reponse>
}

type Reponse = ResultatAdmin | { etat: 'session_expiree' } | { etat: 'erreur_technique' }
type Appel = () => Promise<Reponse>

const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'
type Probleme = 'session' | 'introuvable' | 'technique'

const JOURS_CORBEILLE = 30
const FORMAT_DATE = new Intl.DateTimeFormat('fr-BE', {
  timeZone: FUSEAU,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/* La date où l'entretien mensuel effacera la photo pour de bon. */
function effaceeApres(corbeilleLe: string): string {
  const d = new Date(corbeilleLe)
  d.setUTCDate(d.getUTCDate() + JOURS_CORBEILLE)
  return FORMAT_DATE.format(d)
}

const classeFleche = 'flex size-11 cursor-pointer items-center justify-center border-0 bg-transparent text-white disabled:cursor-default disabled:opacity-30'

function Fleche({
  haut,
  titre,
  nom,
  sens,
  filtre,
  desactivee,
  deplacer,
  lancer,
}: {
  haut: boolean
  titre: string
  nom: string
  sens: -1 | 1
  filtre: MetierId | null
  desactivee: boolean
  deplacer: ActionsListe['deplacer']
  lancer: (e: FormEvent, appel: Appel) => void
}) {
  /* Un petit formulaire : sans JavaScript, il appelle l'action tel quel ;
     avec JavaScript, lancer() l'appelle et affiche l'échec éventuel. */
  const vue: ListeOrdre = { liste: 'galerie', metier: filtre }
  const action = deplacer.bind(null, nom, sens, vue) as unknown as () => Promise<void>
  return (
    <form action={action} onSubmit={(e) => lancer(e, () => deplacer(nom, sens, vue))}>
      <button type="submit" disabled={desactivee} aria-label={`${haut ? 'Monter' : 'Descendre'} « ${titre} »`} className={classeFleche}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={haut ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'} />
        </svg>
      </button>
    </form>
  )
}

/* Où la photo est montrée, en deux mots. */
function destinationDe(p: Photo): string {
  if (p.surRealisations && p.surService) return 'Réalisations · Service'
  return p.surRealisations ? 'Réalisations' : 'Service'
}

function Vignette({ p, taille, opacite }: { p: Photo; taille: number; opacite: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- vignette Cloudinary de l'admin
    <img
      src={urlImage(p.publicId, { largeur: taille * 2, hauteur: taille * 2 })}
      alt=""
      width={taille}
      height={taille}
      className={`flex-none rounded-[4px] object-cover ${opacite}`}
      style={{ width: taille, height: taille }}
    />
  )
}

/* demoVisibles : PHOTOS_DEMO, lu par la page, pour dire « sur le site » comme
   l'accueil du site. maintenant : l'heure du serveur, pour la même borne de
   30 jours que « Restaurer » côté serveur. */
export function ListeRealisations({
  photos,
  filtre,
  actions,
  demoVisibles,
  maintenant,
  gardees,
}: {
  photos: Photo[]
  filtre: MetierId | null
  actions: ActionsListe
  demoVisibles: boolean
  maintenant: Date
  /* Les identifiants des photos qu'un emplacement du site utilise encore. */
  gardees: string[]
}) {
  const router = useRouter()
  const [enCours, setEnCours] = useState(false)
  const [probleme, setProbleme] = useState<Probleme | null>(null)
  /* Le verrou est lu tout de suite : un double toucher n'envoie pas deux appels. */
  const verrou = useRef(false)

  async function lancer(e: FormEvent, appel: Appel) {
    e.preventDefault()
    if (verrou.current) return
    verrou.current = true
    setEnCours(true)
    setProbleme(null)
    try {
      const r = await appel()
      if (r.etat === 'ok') router.refresh()
      else if (r.etat === 'session_expiree') setProbleme('session')
      else setProbleme(r.etat === 'refuse' && r.raison === 'introuvable' ? 'introuvable' : 'technique')
    } catch (err) {
      unstable_rethrow(err)
      console.error("L'action sur la liste a échoué.", err)
      setProbleme('technique')
    } finally {
      verrou.current = false
      setEnCours(false)
    }
  }

  const actives = trierPhotos(photos.filter((p) => !p.corbeilleLe))
  const corbeille = photos.filter((p) => p.corbeilleLe)
  const liste = filtre ? actives.filter((p) => p.metier === filtre) : actives
  /* La même règle que le site : une démo masquée par PHOTOS_DEMO n'y est pas. */
  const visibles = new Set(photosVisibles(actives, { demoVisibles }).map((p) => p.publicId))
  const surLeSite = visibles.size
  const s = actives.length > 1 ? 's' : ''

  return (
    <main className="flex flex-col gap-[18px] px-5 pt-6 pb-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="titre m-0 text-[34px] leading-[1.05]">Mes réalisations</h1>
        <p className="m-0 text-[15px] text-[#969696]">{`${actives.length} photo${s}, ${surLeSite} sur le site`}</p>
      </div>

      <FiltreMetier filtre={filtre} chemin="/admin/realisations" />

      <p className="m-0 text-sm leading-[1.45] text-[#969696]">
        Les flèches changent l&apos;ordre sur le site. Touchez une photo pour la modifier, la masquer ou la supprimer.
      </p>

      {probleme && (
        <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
          {probleme === 'session' ? (
            <>
              Votre session a expiré.{' '}
              <Link href="/admin/connexion" className="underline underline-offset-2">
                Reconnectez-vous.
              </Link>
            </>
          ) : probleme === 'introuvable' ? (
            "Cette photo n'existe plus."
          ) : (
            RETENTER
          )}
        </p>
      )}

      {liste.length === 0 && (
        <p className="m-0 rounded-coin border border-dashed border-bordure-champ px-4 py-7 text-center text-[15px] text-texte">
          Aucune réalisation pour ce métier.
        </p>
      )}

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {liste.map((p, i) => {
          const nom = nomDepuisPublicId(p.publicId)
          const visible = visibles.has(p.publicId)
          return (
            <li key={p.publicId} className="flex items-stretch gap-1 rounded-coin border border-bordure bg-surface py-2 pr-1 pl-2">
              <Link href={`/admin/realisations/${nom}`} className="flex min-w-0 flex-1 items-center gap-3 text-white no-underline">
                <Vignette p={p} taille={72} opacite={visible ? '' : 'opacity-50'} />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-base leading-tight font-semibold">{p.titre.fr}</span>
                  <span className="text-sm text-[#969696]">{metierParId(p.metier).nom.fr}</span>
                  <span className="text-sm text-[#969696]">{destinationDe(p)}</span>
                  <span className="flex gap-1.5">
                    <span
                      className={`rounded-[3px] border px-[7px] py-0.5 text-xs font-medium text-white ${visible ? 'border-bordure-champ' : 'border-[#5a5353] bg-bordure'}`}
                    >
                      {visible ? 'Publiée' : 'Masquée'}
                    </span>
                    {p.demo && <span className="rounded-[3px] border border-dashed border-[#5a5353] px-[7px] py-0.5 text-xs text-texte">Démo</span>}
                  </span>
                </span>
              </Link>
              <span className="flex flex-none flex-col justify-center">
                <Fleche
                  haut
                  titre={p.titre.fr}
                  nom={nom}
                  sens={-1}
                  filtre={filtre}
                  desactivee={enCours || i === 0}
                  deplacer={actions.deplacer}
                  lancer={lancer}
                />
                <Fleche
                  haut={false}
                  titre={p.titre.fr}
                  nom={nom}
                  sens={1}
                  filtre={filtre}
                  desactivee={enCours || i === liste.length - 1}
                  deplacer={actions.deplacer}
                  lancer={lancer}
                />
              </span>
            </li>
          )
        })}
      </ul>

      {corbeille.length > 0 && (
        <details open className="mt-3.5 border-t border-bordure pt-1.5">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-base font-semibold text-white [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2.5">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
              </svg>
              Corbeille ({corbeille.length})
            </span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#969696"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="flex flex-col gap-2.5 pt-1.5">
            {corbeille.map((p) => {
              const gardee = gardees.includes(p.publicId)
              const depassee = conservationDepassee(p.corbeilleLe!, maintenant)
              return (
                <div key={p.publicId} className="flex items-center gap-3 rounded-coin border border-dashed border-bordure-champ p-2">
                  <Vignette p={p} taille={56} opacite="opacity-55" />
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
                    <form
                      action={actions.restaurer.bind(null, nomDepuisPublicId(p.publicId)) as unknown as () => Promise<void>}
                      onSubmit={(e) => lancer(e, () => actions.restaurer(nomDepuisPublicId(p.publicId)))}
                    >
                      <button
                        type="submit"
                        disabled={enCours}
                        className="min-h-11 flex-none disabled:cursor-wait disabled:opacity-70 cursor-pointer rounded-coin border border-texte bg-transparent px-3.5 text-[15px] font-medium text-white"
                      >
                        Restaurer
                      </button>
                    </form>
                  )}
                </div>
              )
            })}
            <p className="m-0 text-[13px] leading-[1.45] text-[#969696]">
              Une photo supprimée quitte le site tout de suite. Vous pouvez la restaurer pendant 30 jours.
            </p>
          </div>
        </details>
      )}
    </main>
  )
}
