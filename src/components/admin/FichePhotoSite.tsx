'use client'

import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useState } from 'react'
import { IMAGES, type CleImage } from '@/content/images'
import { conservationDepassee } from '@/lib/admin/conservation'
import { ouEst, type Retour } from '@/lib/admin/ecrans'
import type { ResultatAdmin } from '@/lib/admin/realisations'
import { urlImage } from '@/lib/photos/url'
import type { ChoixPhoto } from '@/lib/photosSite/choix'
import { EMPLACEMENTS, estPhotoDeDemo } from '@/lib/photosSite/emplacements'
import { ApercusRecadrage } from './ApercusRecadrage'
import { classeBoutonPlein } from './CadreAdmin'
import { EnteteAdmin } from './EnteteAdmin'
import { classeEcran } from './gabarits'

type Reponse = ResultatAdmin | { etat: 'session_expiree' } | { etat: 'erreur_technique' }

export type ActionsFichePhoto = {
  revenir(cle: CleImage): Promise<Reponse>
  texteAlt(cle: CleImage, t: { altFr: string; altNl: string }): Promise<Reponse>
}

const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'

function messageDeRefus(raison: string): string {
  if (raison === 'texte_manquant') return 'Décrivez la photo.'
  if (raison === 'texte_trop_long') return 'Ce texte est trop long.'
  if (raison === 'nl_manquant') return 'Écrivez aussi le texte en néerlandais.'
  if (raison === 'introuvable') return "Il n'y a pas de photo d'avant."
  return RETENTER
}

const fuseau = 'Europe/Brussels'
const jourMois = (iso: string) => new Date(iso).toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit', timeZone: fuseau })

/* La photo d'avant est gardée 30 jours après le remplacement. */
function gardeeJusquau(iso: string): string {
  const fin = new Date(new Date(iso).getTime() + 30 * 24 * 3600 * 1000)
  return fin.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', timeZone: fuseau })
}

const classeBoutonSecondaire =
  'flex min-h-[52px] items-center justify-center rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white'
const classeChamp =
  'min-h-[50px] w-full rounded-coin border border-bordure-champ bg-[#0e0d0d] px-3.5 text-base text-white focus:border-white focus:outline-none'

/* retour : l'écran d'où l'on vient ; les liens vers le remplacement le gardent. */
export function FichePhotoSite({
  cle,
  choix,
  actions,
  retour,
}: {
  cle: CleImage
  choix: ChoixPhoto | null
  actions: ActionsFichePhoto
  retour: Retour
}) {
  const router = useRouter()
  const courante = choix ?? IMAGES[cle]
  const demo = estPhotoDeDemo(cle, choix ?? undefined)
  const position = courante.position ?? '50% 50%'
  const [altFr, setAltFr] = useState(courante.alt.fr)
  const [altNl, setAltNl] = useState(courante.alt.nl)
  const [enCours, setEnCours] = useState(false)
  const [enregistre, setEnregistre] = useState(false)
  const [probleme, setProbleme] = useState<string | 'session' | null>(null)

  /* Après une action, le serveur renvoie le néerlandais retraduit ou la photo
     d'avant : les champs reprennent ce qu'il a gardé. */
  const [vue, setVue] = useState(choix)
  if (vue !== choix) {
    setVue(choix)
    setAltFr(courante.alt.fr)
    setAltNl(courante.alt.nl)
  }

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
      console.error("L'action sur la photo du site a échoué.", e)
      setProbleme(RETENTER)
      return false
    } finally {
      setEnCours(false)
    }
  }

  async function enregistrerTexte() {
    if (await lancer(() => actions.texteAlt(cle, { altFr, altNl }))) {
      setEnregistre(true)
      router.refresh()
    }
  }

  async function revenir() {
    if (await lancer(() => actions.revenir(cle))) router.refresh()
  }

  const src = urlImage(courante.publicId, { largeur: 800, sansRecadrage: true })

  return (
    <div className={classeEcran}>
      <EnteteAdmin retour={retour} />

      <main className="flex flex-col gap-5 px-5 pt-5 pb-8 lg:gap-9 lg:p-0">
        <div className="flex flex-col gap-1.5">
          <h1 className="titre m-0 text-[32px] leading-[1.05] lg:text-[44px]">{EMPLACEMENTS[cle].nom}</h1>
          <p className="m-0 text-[15px] leading-[1.45] text-texte lg:text-base">{ouEst(cle)}</p>
        </div>

        {/* Sur ordinateur : la photo à gauche, ce qu'on peut en faire à droite. */}
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:items-start lg:gap-x-10 xl:gap-x-14">
          <div className="flex flex-col gap-5 lg:gap-7">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary de l'admin */}
              <img
                src={src}
                alt={courante.alt.fr}
                className="block aspect-[4/3] w-full rounded-coin object-cover"
                style={{ objectPosition: position }}
              />
              <span className="absolute top-2.5 left-2.5 rounded-[3px] bg-black/75 px-[9px] py-1 text-[13px] font-medium text-white">
                {demo || !choix ? 'Photo de démo' : `Votre photo, remplacée le ${jourMois(choix.remplaceeLe)}`}
              </span>
            </div>

            <section className="flex flex-col gap-2.5">
              <h2 className="m-0 text-[15px] font-medium text-white">Ce que voient les visiteurs</h2>
              <ApercusRecadrage src={src} position={position} />
            </section>
          </div>

          <div className="flex flex-col gap-5 lg:gap-8">
            <div className="flex flex-col gap-2.5">
              <Link href={`/admin/photos/${cle}/remplacer?retour=${retour.cible}`} className={`${classeBoutonPlein} gap-2 no-underline`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="9" cy="10" r="2" />
                  <path d="m21 16-5-5-9 9" />
                </svg>
                Envoyer une nouvelle photo
              </Link>
              <Link href={`/admin/photos/${cle}/remplacer?depuis=mes-photos&retour=${retour.cible}`} className={`${classeBoutonSecondaire} no-underline`}>
                Choisir parmi mes photos
              </Link>
              {choix?.avant && !conservationDepassee(choix.avant.remplaceeLe, new Date()) && (
                <div className="flex items-center gap-3 rounded-coin border border-bordure p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary de l'admin */}
                  <img
                    src={urlImage(choix.avant.publicId, { largeur: 128, hauteur: 96, sansRecadrage: Boolean(choix.avant.position) })}
                    alt="Photo d'avant"
                    className="h-12 w-16 flex-none rounded-[4px] object-cover"
                    style={choix.avant.position ? { objectPosition: choix.avant.position } : undefined}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={revenir}
                      disabled={enCours}
                      className="min-h-11 cursor-pointer self-start border-0 bg-transparent p-0 text-base font-semibold text-white underline underline-offset-[3px] disabled:cursor-wait disabled:opacity-70"
                    >
                      Revenir à la photo d&apos;avant
                    </button>
                    <span className="text-[13px] text-texte-2">Gardée jusqu&apos;au {gardeeJusquau(choix.avant.remplaceeLe)}</span>
                  </span>
                </div>
              )}
            </div>

            <section className="flex flex-col gap-3 border-t border-bordure pt-5">
              <div className="flex flex-col gap-1">
                <h2 className="titre m-0 text-xl tracking-[0.04em]">Ce que montre la photo</h2>
                <p className="m-0 text-sm leading-[1.45] text-texte-2">Une phrase lue par les personnes aveugles et par Google.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="alt-fr" className="text-[15px] font-medium text-white">
                  En français
                </label>
                <input id="alt-fr" type="text" value={altFr} onChange={(e) => setAltFr(e.target.value)} className={classeChamp} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="alt-nl" className="flex items-center justify-between text-[15px] font-medium text-white">
                  En néerlandais
                  <span className="rounded-[3px] border border-bordure-champ px-[7px] py-0.5 text-xs font-medium text-texte">
                    {choix?.altNlAVerifier ? 'Traduction à vérifier' : 'Traduit automatiquement'}
                  </span>
                </label>
                <input id="alt-nl" type="text" value={altNl} onChange={(e) => setAltNl(e.target.value)} className={classeChamp} />
              </div>
              {probleme === 'session' && (
                <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                  Votre session a expiré.{' '}
                  <Link href="/admin/connexion" className="underline underline-offset-2">
                    Reconnectez-vous.
                  </Link>
                </p>
              )}
              {probleme && probleme !== 'session' && (
                <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                  {probleme}
                </p>
              )}
              {enregistre && (
                <p role="status" className="m-0 text-[15px] text-white">
                  Enregistré. Sur le site en moins d&apos;une minute.
                </p>
              )}
              <button
                type="button"
                onClick={enregistrerTexte}
                disabled={enCours}
                className="min-h-[52px] cursor-pointer rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white disabled:cursor-wait disabled:opacity-70"
              >
                Enregistrer le texte
              </button>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
