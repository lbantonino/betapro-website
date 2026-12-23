'use client'

import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from 'react'
import type { CleImage } from '@/content/images'
import type { Retour } from '@/lib/admin/ecrans'
import { urlImage } from '@/lib/photos/url'
import { deplacerPoint, lirePoint, pointDepuisClic, POINT_PAR_DEFAUT } from '@/lib/admin/point'
import type { NouvellePhoto } from '@/lib/photosSite/choix'
import type { ResultatAdmin } from '@/lib/admin/realisations'
import type { reduirePhoto } from '@/lib/admin/reduction'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { EMPLACEMENTS, SEUILS } from '@/lib/photosSite/emplacements'
import { messageTropPetite } from '@/lib/photosSite/messages'
import { ApercusRecadrage } from './ApercusRecadrage'
import { classeBoutonPlein } from './CadreAdmin'
import { ChoixPhotos } from './ChoixPhotos'
import { classeEcran, classeEntete, classeRetour } from './gabarits'
import { GrilleMesPhotos, type PhotoChoisissable } from './GrilleMesPhotos'
import { Selon } from './Selon'
import { useAmener } from './useAmener'
import { PAS_UNE_PHOTO, useDepotPhotos } from './useDepotPhotos'

export type { PhotoChoisissable }

type Echec = { etat: 'session_expiree' | 'erreur_technique' }

/* Ce que le formulaire sait faire côté réseau. Les vraies fonctions sont
   branchées par FormulaireRemplacementReel ; les tests en donnent de fausses. */
export type Envoi = {
  signer(): Promise<SignatureEnvoi | Echec>
  preparer(f: File): ReturnType<typeof reduirePhoto>
  televerser(b: Blob, s: SignatureEnvoi): Promise<string>
  remplacer(cle: CleImage, n: Omit<NouvellePhoto, 'largeur'>): Promise<ResultatAdmin | Echec>
}

const ALT_MAX = 160
const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'
const NL_MANQUANT = 'Écrivez aussi le texte en néerlandais.'
const TROP_LONG = 'Ce texte est trop long.'
const TROP_LOURDE = 'Cette photo dépasse 10 Mo, même réduite. Choisissez-en une autre.'

/* Le message d'un refus du serveur, ramené à ce qui se dit à l'écran. */
function messageDeRefus(raison: string, cle: CleImage): string {
  if (raison === 'trop_petite') return messageTropPetite(cle)
  if (raison === 'position_invalide') return 'Placez le point important sur la photo.'
  if (raison === 'texte_manquant') return 'Décrivez la photo.'
  if (raison === 'texte_trop_long') return TROP_LONG
  if (raison === 'nl_manquant') return NL_MANQUANT
  if (raison === 'introuvable') return "Il n'y a pas de photo d'avant."
  return RETENTER
}

/* fichier et envoi sont nuls quand la photo vient des réalisations : elle est déjà chez Cloudinary. */
type Choisie = { fichier: File | null; apercu: string; envoi: Blob | null; largeur: number | null }

const classeChamp =
  'min-h-[50px] w-full rounded-coin border border-bordure-champ bg-[#0e0d0d] px-3.5 text-base text-white focus:border-white focus:outline-none'

function Etape({ n, titre, children }: { n: number; titre: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 flex items-center gap-2.5 text-lg font-semibold text-white">
        <span className="flex size-7 items-center justify-center rounded-[4px] bg-rouge text-[15px]" aria-hidden="true">
          {n}
        </span>
        <span>{titre}</span>
      </h2>
      {children}
    </section>
  )
}

function Alerte({ children, ref }: { children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} role="alert" className="flex gap-3 rounded-coin border border-[#f2a0a0] bg-surface px-4 py-3.5">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f2a0a0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px flex-none">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5v.5" />
      </svg>
      <p className="m-0 text-[15px] leading-[1.45] text-white">{children}</p>
    </div>
  )
}

export function FormulaireRemplacement({
  cle,
  traductionEpuisee,
  envoyer,
  mesPhotos,
  ouvrirMesPhotos,
  retour,
}: {
  cle: CleImage
  traductionEpuisee: boolean
  envoyer: Envoi
  mesPhotos: PhotoChoisissable[]
  ouvrirMesPhotos: boolean
  /** L'écran d'où l'on vient : le retour à la fiche le garde. */
  retour: Retour
}) {
  const [choisie, setChoisie] = useState<Choisie | null>(null)
  const [lourde, setLourde] = useState(false)
  const [position, setPosition] = useState(POINT_PAR_DEFAUT)
  const [altFr, setAltFr] = useState('')
  const [altNl, setAltNl] = useState('')
  const [nlRequis, setNlRequis] = useState(traductionEpuisee)
  const [erreur, setErreur] = useState<string | 'session' | null>(null)
  const [enCours, setEnCours] = useState(false)
  /* Une nouvelle photo se prépare : l'écran montre encore la précédente.
     « Enregistrer » attend, sinon on publierait l'une en montrant l'autre. */
  const [enPreparation, setEnPreparation] = useState(false)
  const [enregistre, setEnregistre] = useState(false)
  const enCoursRef = useRef(false)
  /* Le dernier choix de photo : une préparation lente ne remplace pas un choix plus récent. */
  const numeroChoix = useRef(0)
  /* La photo déjà envoyée à Cloudinary : un nouvel essai ne la renvoie pas. */
  const envoyee = useRef<string | null>(null)
  const apercu = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (apercu.current) URL.revokeObjectURL(apercu.current)
    },
    [],
  )

  const seuil = SEUILS[cle]
  const tropPetite = choisie !== null && choisie.largeur !== null && choisie.largeur < seuil

  /* Un choix fait loin de la suite (dans une longue grille, ou une photo lâchée
     en haut de la page) : la suite, ou le refus, vient à l'écran. */
  const suite = useRef<HTMLDivElement>(null)
  const refus = useRef<HTMLDivElement>(null)
  const alerte = useRef<HTMLParagraphElement>(null)
  const amener = useAmener(() => {
    const message = alerte.current ?? refus.current
    return message ? { cible: message, block: 'center' } : { cible: suite.current, block: 'start' }
  })

  const survol = useDepotPhotos(([photo]) => {
    if (enCoursRef.current) return
    if (photo) return void choisir([photo], true)
    setErreur(PAS_UNE_PHOTO)
    amener()
  })

  async function choisir([fichier]: File[], loin = false) {
    const numero = ++numeroChoix.current
    setErreur(null)
    setEnregistre(false)
    setLourde(false)
    setEnPreparation(true)
    try {
      /* La photo est réduite tout de suite : sa largeur d'origine permet de refuser une photo
         trop petite avant tout envoi. Le serveur reste l'autorité. */
      const prete = await envoyer.preparer(fichier)
      if (numero !== numeroChoix.current) return
      envoyee.current = null
      if (apercu.current) URL.revokeObjectURL(apercu.current)
      apercu.current = null
      if (prete.etat === 'trop_lourde') {
        setChoisie(null)
        setLourde(true)
        return
      }
      apercu.current = URL.createObjectURL(fichier)
      setChoisie({ fichier, apercu: apercu.current, envoi: prete.envoi, largeur: prete.largeurOrigine })
      setPosition(POINT_PAR_DEFAUT)
    } catch (err) {
      console.error('La photo choisie ne peut pas être préparée.', err)
      if (numero === numeroChoix.current) setErreur(RETENTER)
    } finally {
      if (numero === numeroChoix.current) {
        setEnPreparation(false)
        if (loin) amener()
      }
    }
  }

  /* Une réalisation : rien à envoyer, son identifiant est déjà celui de Cloudinary. */
  function choisirRealisation(p: PhotoChoisissable) {
    ++numeroChoix.current
    amener()
    setEnPreparation(false)
    setErreur(null)
    setEnregistre(false)
    setLourde(false)
    if (apercu.current) URL.revokeObjectURL(apercu.current)
    apercu.current = null
    envoyee.current = p.publicId
    setChoisie({ fichier: null, apercu: urlImage(p.publicId, { largeur: 1200, sansRecadrage: true }), envoi: null, largeur: p.largeur })
    setPosition(POINT_PAR_DEFAUT)
    setAltFr(p.titreFr)
    setAltNl(p.titreNl)
  }

  function toucher(e: MouseEvent<HTMLDivElement>) {
    setPosition(pointDepuisClic(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY))
    setEnregistre(false)
  }

  function bougerAuClavier(e: KeyboardEvent<HTMLButtonElement>) {
    const pas: Record<string, [number, number]> = {
      ArrowLeft: [-5, 0],
      ArrowRight: [5, 0],
      ArrowUp: [0, -5],
      ArrowDown: [0, 5],
    }
    const p = pas[e.key]
    if (!p) return
    e.preventDefault()
    setPosition((avant) => deplacerPoint(avant, p[0], p[1]))
    setEnregistre(false)
  }

  async function enregistrer() {
    if (enCoursRef.current || !choisie || tropPetite) return
    setErreur(null)
    const fr = altFr.trim()
    const nl = altNl.trim()
    if (!fr) return setErreur('Décrivez la photo.')
    if (fr.length > ALT_MAX || nl.length > ALT_MAX) return setErreur(TROP_LONG)
    if (nlRequis && !nl) return setErreur(NL_MANQUANT)

    enCoursRef.current = true
    setEnCours(true)
    try {
      let publicId = envoyee.current
      if (!publicId) {
        if (!choisie.envoi) return setErreur(RETENTER)
        const signature = await envoyer.signer()
        if ('etat' in signature) return setErreur(signature.etat === 'session_expiree' ? 'session' : RETENTER)
        publicId = await envoyer.televerser(choisie.envoi, signature)
        envoyee.current = publicId
      }
      const r = await envoyer.remplacer(cle, { publicId, position, altFr: fr, ...(nl ? { altNl: nl } : {}) })
      if (r.etat === 'ok') return setEnregistre(true)
      if (r.etat === 'session_expiree') return setErreur('session')
      if (r.etat === 'refuse') {
        if (r.raison === 'nl_manquant') setNlRequis(true)
        // La photo envoyée est refusée : un autre choix partira à neuf.
        if (choisie.envoi && (r.raison === 'trop_petite' || r.raison === 'hors_dossier')) envoyee.current = null
        return setErreur(messageDeRefus(r.raison, cle))
      }
      setErreur(RETENTER)
    } catch (err) {
      unstable_rethrow(err)
      /* Réseau coupé, site redéployé : la saisie reste, on peut réessayer. */
      console.error('Le remplacement de la photo a échoué.', err)
      setErreur(RETENTER)
    } finally {
      enCoursRef.current = false
      setEnCours(false)
    }
  }

  const { x, y } = lirePoint(position)

  return (
    <div className={classeEcran}>
      <header className={classeEntete}>
        <Link href={`/admin/photos/${cle}?retour=${retour.cible}`} className={classeRetour}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
          Annuler
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto lg:hidden" />
      </header>

      <main className="flex flex-col gap-7 px-5 pt-5 pb-8 lg:gap-10 lg:p-0">
        <div className="flex flex-col gap-1">
          <h1 className="titre m-0 text-[32px] leading-[1.05] lg:text-[44px]">Remplacer la photo</h1>
          <p className="m-0 text-[15px] text-texte-2 lg:text-base">{EMPLACEMENTS[cle].nom}</p>
        </div>

        <Etape n={1} titre="Choisissez une photo">
          {/* Pendant « Enregistrer », plus de nouveau choix : l'aperçu montré
              resterait celui d'une photo qui n'est pas celle enregistrée. */}
          {ouvrirMesPhotos && (
            <div className="flex flex-col gap-2.5">
              <h3 className="m-0 text-[15px] font-medium text-white">Choisir parmi mes photos</h3>
              <GrilleMesPhotos photos={mesPhotos} seuil={seuil} desactivee={enCours} onChoisir={choisirRealisation} />
            </div>
          )}
          <ChoixPhotos compact={choisie !== null || ouvrirMesPhotos} desactive={enCours} survol={survol} onChoix={choisir} />
          {choisie && !tropPetite && choisie.largeur !== null && (
            <p className="m-0 text-sm leading-[1.45] text-texte-2">
              Photo choisie : {choisie.largeur} px de large.
              {choisie.largeur > 3000 ? " Elle sera réduite à 3000 px avant l'envoi, sans perte visible." : ''}
            </p>
          )}
          {tropPetite && <Alerte ref={refus}>{messageTropPetite(cle)}</Alerte>}
          {lourde && <Alerte ref={refus}>{TROP_LOURDE}</Alerte>}
        </Etape>

        {choisie && !tropPetite && (
          <div ref={suite} className="flex scroll-mt-5 flex-col gap-7 lg:grid lg:scroll-mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 xl:gap-x-14">
            <Etape n={2} titre={<><Selon telephone="Touchez" ordinateur="Cliquez sur" /> le point important</>}>
              <p className="m-0 -mt-1.5 text-sm leading-[1.45] text-texte-2">Il restera visible sur téléphone comme sur ordinateur.</p>
              {/* Toucher n'importe où place le point ; le repère, lui, est un vrai bouton pour le clavier.
                  La photo est montrée entière et la zone l'épouse exactement : le point se mesure donc
                  sur la photo elle-même, comme object-position le lira (écart avec la maquette, voulu). */}
              <div
                data-testid="zone-point"
                onClick={toucher}
                className="relative mx-auto w-fit max-w-full cursor-crosshair touch-manipulation overflow-hidden rounded-coin bg-surface"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local de la photo choisie */}
                <img src={choisie.apercu} alt="" className="block h-auto max-h-[60vh] w-auto max-w-full" />
                <button
                  type="button"
                  aria-label="Point important"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={bougerAuClavier}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className="absolute -mt-5 -ml-5 box-border flex size-10 cursor-pointer items-center justify-center rounded-full border-[3px] border-white bg-transparent p-0 shadow-[0_0_0_2px_rgba(0,0,0,0.45),0_2px_10px_rgba(0,0,0,0.5)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-rouge shadow-[0_0_0_2px_#fff]" />
                </button>
              </div>
            </Etape>

            <div className="flex flex-col gap-7 lg:gap-9">
              <Etape n={3} titre="Vérifiez les aperçus">
                <ApercusRecadrage src={choisie.apercu} position={position} />
              </Etape>

              <Etape n={4} titre="Ce que montre la photo">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="alt-fr" className="text-[15px] font-medium text-white">
                    En une phrase
                  </label>
                  <input
                    id="alt-fr"
                    type="text"
                    value={altFr}
                    onChange={(e) => setAltFr(e.target.value)}
                    placeholder="Ex. : Maison neuve en briques, vue de la rue"
                    className={classeChamp}
                  />
                </div>
                {nlRequis ? (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="alt-nl" className="text-[15px] font-medium text-white">
                      En néerlandais
                    </label>
                    <input id="alt-nl" type="text" value={altNl} onChange={(e) => setAltNl(e.target.value)} className={classeChamp} />
                    <p className="m-0 text-sm leading-[1.45] text-texte-2">
                      La traduction automatique n&apos;est plus disponible : écrivez aussi le texte en néerlandais.
                    </p>
                  </div>
                ) : (
                  <p className="m-0 text-sm leading-[1.45] text-texte-2">
                    Le néerlandais se fait tout seul. Cette phrase sert aux personnes aveugles et à Google.
                  </p>
                )}
              </Etape>

              <div className="flex flex-col gap-3">
                {erreur === 'session' && (
                  <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                    Votre session a expiré.{' '}
                    <Link href="/admin/connexion" className="underline underline-offset-2">
                      Reconnectez-vous.
                    </Link>
                  </p>
                )}
                {erreur && erreur !== 'session' && (
                  <p ref={alerte} role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                    {erreur}
                  </p>
                )}
                <button type="button" onClick={enregistrer} disabled={enCours || enPreparation} className={classeBoutonPlein}>
                  Enregistrer
                </button>
                {enregistre && (
                  <div role="status" className="flex flex-col items-center gap-2">
                    <p className="m-0 text-[15px] text-white">Enregistré. Sur le site en moins d&apos;une minute.</p>
                    <Link href={`/admin/photos/${cle}?retour=${retour.cible}`} className="flex min-h-11 items-center text-[15px] text-texte">
                      Retour à la photo
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {/* Une erreur sans photo à enregistrer (préparation impossible, fichier refusé). */}
        {(!choisie || tropPetite) && erreur && erreur !== 'session' && (
          <p ref={alerte} role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
            {erreur}
          </p>
        )}
      </main>
    </div>
  )
}
