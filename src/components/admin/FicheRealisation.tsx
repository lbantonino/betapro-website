'use client'

import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useState } from 'react'
import { METIERS, type MetierId } from '@/content/metiers'
import { conservationDepassee } from '@/lib/admin/conservation'
import type { Retour } from '@/lib/admin/ecrans'
import type { ModificationRealisation, ResultatAdmin } from '@/lib/admin/realisations'
import type { Photo } from '@/lib/photos/types'
import { urlImage } from '@/lib/photos/url'
import { classeBoutonPlein } from './CadreAdmin'
import { CasesDestination, MESSAGE_DESTINATION } from './CasesDestination'
import { EnteteAdmin } from './EnteteAdmin'
import { classeEcran, classeMessage } from './gabarits'

type Reponse = ResultatAdmin | { etat: 'session_expiree' } | { etat: 'erreur_technique' }

export type ActionsFiche = {
  modifier(nom: string, m: ModificationRealisation): Promise<Reponse>
  changerPublication(nom: string, publiee: boolean): Promise<Reponse>
  corbeille(nom: string): Promise<Reponse>
  restaurer(nom: string): Promise<Reponse>
}

const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'

/* Le message du refus, le même que sur l'écran « Ajouter des réalisations ». */
function messageDeRefus(raison: string): string {
  if (raison === 'texte_manquant') return 'Ajoutez un titre.'
  if (raison === 'texte_trop_long') return 'Ce texte est trop long.'
  if (raison === 'nl_manquant') return 'Écrivez aussi le texte en néerlandais.'
  if (raison === 'destination_manquante') return MESSAGE_DESTINATION
  if (raison === 'introuvable') return "Cette photo n'existe plus."
  return RETENTER
}

const classeChamp =
  'min-h-[50px] w-full rounded-coin border border-bordure-champ bg-[#0e0d0d] px-3.5 text-base text-white focus:border-white focus:outline-none'
const classeLabel = 'text-[15px] font-medium text-white'
const classeSousTitre = 'titre m-0 text-xl tracking-[0.04em]'

function Alerte({ probleme }: { probleme: string }) {
  return (
    <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
      {probleme === 'session' ? (
        <>
          Votre session a expiré.{' '}
          <Link href="/admin/connexion" className="underline underline-offset-2">
            Reconnectez-vous.
          </Link>
        </>
      ) : (
        probleme
      )}
    </p>
  )
}

/* demoVisibles : PHOTOS_DEMO, lu par la page ; maintenant : l'heure du serveur,
   pour la même borne de 30 jours que « Restaurer » côté serveur. */
export function FicheRealisation({
  photo,
  nom,
  traductionEpuisee,
  actions,
  demoVisibles,
  maintenant,
  fondDe,
  gardee,
  retour,
}: {
  photo: Photo
  nom: string
  traductionEpuisee: boolean
  actions: ActionsFiche
  demoVisibles: boolean
  maintenant: Date
  /* Les noms des emplacements du site où cette photo sert de fond. */
  fondDe: string[]
  /* Vrai tant qu'un emplacement l'utilise, comme photo actuelle ou « photo d'avant » : elle n'est pas effacée. */
  gardee: boolean
  /* L'écran d'où l'on vient : en-tête et bouton de retour de la corbeille. */
  retour: Retour
}) {
  const router = useRouter()
  const [metier, setMetier] = useState<MetierId>(photo.metier)
  const [titreFr, setTitreFr] = useState(photo.titre.fr)
  const [legendeFr, setLegendeFr] = useState(photo.legende.fr)
  const [titreNl, setTitreNl] = useState(photo.titre.nl)
  const [legendeNl, setLegendeNl] = useState(photo.legende.nl)
  const [publiee, setPubliee] = useState(photo.publiee)
  const [surRealisations, setSurRealisations] = useState(photo.surRealisations)
  const [surService, setSurService] = useState(photo.surService)
  /* Une démo publiée n'est pas sur le site quand PHOTOS_DEMO les masque. */
  const demoMasquee = photo.demo && !demoVisibles
  const [confirmation, setConfirmation] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [enregistre, setEnregistre] = useState(false)
  /* L'écran de la corbeille vient du serveur : la page relue montre la photo supprimée. */
  const supprimee = !!photo.corbeilleLe
  const tropTard = !!photo.corbeilleLe && conservationDepassee(photo.corbeilleLe, maintenant)
  const [probleme, setProbleme] = useState<string | 'session' | null>(null)

  /* Après une action, la page est relue : les champs reprennent ce que le
     serveur a changé (le néerlandais retraduit, par exemple), et lui seul. Ce
     qui est tapé et pas encore enregistré reste, après « Masquer du site ». */
  const [vue, setVue] = useState(photo)
  if (vue !== photo) {
    setVue(photo)
    if (photo.metier !== vue.metier) setMetier(photo.metier)
    if (photo.titre.fr !== vue.titre.fr) setTitreFr(photo.titre.fr)
    if (photo.legende.fr !== vue.legende.fr) setLegendeFr(photo.legende.fr)
    if (photo.titre.nl !== vue.titre.nl) setTitreNl(photo.titre.nl)
    if (photo.legende.nl !== vue.legende.nl) setLegendeNl(photo.legende.nl)
    if (photo.surRealisations !== vue.surRealisations) setSurRealisations(photo.surRealisations)
    if (photo.surService !== vue.surService) setSurService(photo.surService)
    setPubliee(photo.publiee)
  }

  /* Un seul passage pour les trois actions : boutons bloqués pendant l'appel,
     la saisie reste quoi qu'il arrive. Retourne vrai si l'action a réussi. */
  async function lancer(appel: () => Promise<Reponse>): Promise<boolean> {
    setEnCours(true)
    setProbleme(null)
    setEnregistre(false)
    try {
      const r = await appel()
      if (r.etat === 'ok') return true
      if (r.etat === 'session_expiree') setProbleme('session')
      else setProbleme(r.etat === 'refuse' ? messageDeRefus(r.raison) : RETENTER)
      return false
    } catch (e) {
      unstable_rethrow(e)
      console.error("L'action sur la réalisation a échoué.", e)
      setProbleme(RETENTER)
      return false
    } finally {
      setEnCours(false)
    }
  }

  async function enregistrer() {
    if (!surRealisations && !surService) {
      setEnregistre(false)
      setProbleme(MESSAGE_DESTINATION)
      return
    }
    const ok = await lancer(() => actions.modifier(nom, { metier, titreFr, legendeFr, titreNl, legendeNl, surRealisations, surService }))
    if (ok) {
      setEnregistre(true)
      router.refresh()
    }
  }

  async function basculer() {
    const ok = await lancer(() => actions.changerPublication(nom, !publiee))
    if (ok) setPubliee(!publiee)
  }

  async function supprimer() {
    const ok = await lancer(() => actions.corbeille(nom))
    setConfirmation(false)
    if (ok) router.refresh()
  }

  async function restaurer() {
    const ok = await lancer(() => actions.restaurer(nom))
    if (ok) {
      router.refresh()
    }
  }

  return (
    <div className={classeEcran}>
      <EnteteAdmin retour={retour} />

      {supprimee ? (
        <main className={`flex flex-col gap-[18px] px-6 pt-24 ${classeMessage}`}>
          <h1 className="titre m-0 text-[30px] leading-[1.1] lg:text-[36px]">Photo mise à la corbeille</h1>
          <p className="m-0 text-base leading-normal text-texte">
            {fondDe.length > 0
              ? `Elle n'est plus dans vos réalisations, mais elle sert encore de fond : ${fondDe.join(', ')}.`
              : "Elle n'est plus sur le site."}
            {tropTard || gardee ? '' : ' Vous pouvez la restaurer pendant 30 jours.'}
          </p>
          {gardee && <p className="m-0 text-base leading-normal text-texte">Gardée tant qu&apos;elle sert de fond</p>}
          {probleme && <Alerte probleme={probleme} />}
          {/* Passé 30 jours, le serveur refuse : pas de bouton qui échouerait. */}
          {tropTard ? (
            !gardee && <p className="m-0 text-base leading-normal text-texte">Ne peut plus être restaurée.</p>
          ) : (
            <button
              type="button"
              onClick={restaurer}
              disabled={enCours}
              className="min-h-[52px] cursor-pointer rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white disabled:cursor-wait disabled:opacity-70"
            >
              Restaurer
            </button>
          )}
          <Link href={retour.href} className={`${classeBoutonPlein} no-underline`}>
            {`Retour : ${retour.libelle}`}
          </Link>
        </main>
      ) : (
        <main className="flex flex-col gap-5 px-5 pt-5 pb-8 lg:gap-9 lg:p-0">
          <h1 className="titre m-0 text-[30px] leading-[1.05] lg:text-[44px]">Modifier la réalisation</h1>

          {/* Sur ordinateur : la photo reste en vue à gauche, ses textes à droite. */}
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-x-10 xl:gap-x-14">
            <div className="flex flex-col gap-5 lg:sticky lg:top-11">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary de l'admin */}
                <img
                  src={urlImage(photo.publicId, { largeur: 800, hauteur: 600 })}
                  alt={photo.titre.fr}
                  className={`block aspect-[4/3] w-full rounded-coin object-cover ${publiee && !demoMasquee ? '' : 'opacity-50'}`}
                />
                <span className="absolute top-2.5 left-2.5 flex gap-1.5">
                  <span className="rounded-[3px] bg-black/75 px-[9px] py-1 text-[13px] font-medium text-white">
                    {publiee && !demoMasquee ? 'Publiée' : 'Masquée du site'}
                  </span>
                  {photo.demo && <span className="rounded-[3px] bg-black/75 px-[9px] py-1 text-[13px] text-texte">Démo</span>}
                </span>
              </div>
              {demoMasquee && <p className="m-0 -mt-2 text-sm leading-[1.45] text-[#969696]">Les photos de démo ne sont plus affichées sur le site.</p>}

              {fondDe.length > 0 && (
                <p className="m-0 -mt-2 text-sm leading-[1.45] text-texte">Cette photo sert aussi de fond : {fondDe.join(', ')}.</p>
              )}
            </div>

            <div className="flex flex-col gap-5 lg:gap-7">
              {traductionEpuisee && (
                <p role="status" className="m-0 rounded-coin border border-[#f2a0a0] bg-surface px-4 py-3.5 text-[15px] leading-[1.45] text-white">
                  La traduction automatique n&apos;est plus disponible : écrivez aussi le texte en néerlandais.
                </p>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="metier" className={classeLabel}>
                  Métier
                </label>
                <select
                  id="metier"
                  value={metier}
                  onChange={(e) => setMetier(e.target.value as MetierId)}
                  className={`${classeChamp} fleche`}
                >
                  {METIERS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nom.fr}
                    </option>
                  ))}
                </select>
              </div>

              <CasesDestination
                id="destination"
                metier={metier}
                surRealisations={surRealisations}
                surService={surService}
                onChange={(c) => {
                  if (c.surRealisations !== undefined) setSurRealisations(c.surRealisations)
                  if (c.surService !== undefined) setSurService(c.surService)
                }}
              />

              <div className="flex flex-col gap-5 large:grid large:grid-cols-2 large:items-start large:gap-x-8">
                <section className="flex flex-col gap-3">
                  <h2 className={classeSousTitre}>Français</h2>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="titre-fr" className={classeLabel}>
                      Titre
                    </label>
                    <input id="titre-fr" type="text" value={titreFr} onChange={(e) => setTitreFr(e.target.value)} className={classeChamp} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="legende-fr" className={classeLabel}>
                      Légende
                    </label>
                    <textarea
                      id="legende-fr"
                      value={legendeFr}
                      onChange={(e) => setLegendeFr(e.target.value)}
                      className={`${classeChamp} min-h-[76px] resize-y py-3 leading-[1.4]`}
                    />
                  </div>
                </section>

                <section className="flex flex-col gap-3 border-t border-bordure pt-5 large:border-0 large:pt-0">
                  <div className="flex items-center justify-between gap-2.5">
                    <h2 className={classeSousTitre}>Néerlandais</h2>
                    <span
                      className={`rounded-[3px] border px-2 py-[3px] text-xs font-medium ${photo.nlAVerifier ? 'border-[#f2a0a0] text-[#f2a0a0]' : 'border-bordure-champ text-texte'}`}
                    >
                      {photo.nlAVerifier ? 'Traduction à vérifier' : 'Traduit automatiquement'}
                    </span>
                  </div>
                  {photo.nlAVerifier && (
                    <p className="m-0 text-sm leading-[1.45] text-[#f2a0a0]">
                      La traduction n&apos;a pas répondu : le néerlandais reprend le français. Corrigez-le ou enregistrez plus tard.
                    </p>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="titre-nl" className={classeLabel}>
                      Titre en néerlandais
                    </label>
                    <input id="titre-nl" type="text" value={titreNl} onChange={(e) => setTitreNl(e.target.value)} className={classeChamp} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="legende-nl" className={classeLabel}>
                      Légende en néerlandais
                    </label>
                    <textarea
                      id="legende-nl"
                      value={legendeNl}
                      onChange={(e) => setLegendeNl(e.target.value)}
                      className={`${classeChamp} min-h-[76px] resize-y py-3 leading-[1.4]`}
                    />
                  </div>
                  <p className="m-0 text-sm leading-[1.45] text-[#969696]">
                    Si vous changez le français, le néerlandais est retraduit en enregistrant. Si vous corrigez les deux, votre néerlandais est gardé.
                  </p>
                </section>
              </div>

              {probleme && <Alerte probleme={probleme} />}

              <div className="flex flex-col gap-2.5 pt-1 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-4 lg:gap-y-3">
                <button type="button" onClick={enregistrer} disabled={enCours} className={`${classeBoutonPlein} lg:flex-1`}>
                  Enregistrer
                </button>
                {enregistre && (
                  <p role="status" className="m-0 text-center text-[15px] text-white lg:order-last lg:basis-full lg:text-left">
                    Enregistré. Sur le site en moins d&apos;une minute.
                  </p>
                )}
                <button
                  type="button"
                  onClick={basculer}
                  disabled={enCours}
                  className="flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white disabled:cursor-wait disabled:opacity-70 lg:min-h-[54px] lg:px-6"
                >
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
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  {publiee ? 'Masquer du site' : 'Publier sur le site'}
                </button>

                {!confirmation && (
                  <button
                    type="button"
                    onClick={() => setConfirmation(true)}
                    disabled={enCours}
                    className="min-h-12 cursor-pointer border-0 bg-transparent text-base font-medium text-[#f2a0a0] underline underline-offset-[3px] disabled:opacity-70 lg:px-3"
                  >
                    Supprimer
                  </button>
                )}
                {confirmation && (
                  <div role="alertdialog" aria-labelledby="titre-suppr" className="flex flex-col gap-3 rounded-coin border border-[#f2a0a0] bg-surface p-[18px] lg:basis-full lg:p-6">
                    <h2 id="titre-suppr" className="m-0 text-lg font-semibold text-white">
                      Supprimer cette photo ?
                    </h2>
                    <p className="m-0 text-[15px] leading-[1.45] text-texte">
                      {fondDe.length > 0
                        ? `Elle quitte vos réalisations tout de suite, mais reste en fond : ${fondDe.join(', ')}.`
                        : 'Elle quitte le site tout de suite.'}{' '}
                      Vous pourrez la restaurer pendant 30 jours depuis la corbeille.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setConfirmation(false)}
                        disabled={enCours}
                        className="min-h-[50px] cursor-pointer rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white disabled:opacity-70"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={supprimer}
                        disabled={enCours}
                        className="min-h-[50px] cursor-pointer rounded-coin border-0 bg-rouge text-base font-semibold text-white disabled:cursor-wait disabled:opacity-70"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  )
}
