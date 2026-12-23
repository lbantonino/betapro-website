'use client'

import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { METIERS, type MetierId } from '@/content/metiers'
import type { Retour, Vers } from '@/lib/admin/ecrans'
import type { NlPublication, ResultatAdmin, SaisieRealisation } from '@/lib/admin/realisations'
import type { reduirePhoto } from '@/lib/admin/reduction'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { classeBoutonPlein } from './CadreAdmin'
import { MESSAGE_DESTINATION } from './CasesDestination'
import { CarteAjout, type ErreursPhoto, type SaisiePhoto } from './CarteAjout'
import { ChoixPhotos } from './ChoixPhotos'
import { EnteteAdmin } from './EnteteAdmin'
import { classeEcran, classeMessage } from './gabarits'
import { useAmener } from './useAmener'
import { PAS_UNE_PHOTO, useDepotPhotos } from './useDepotPhotos'
import { useGarderSaisie } from './useGarderSaisie'

type Echec = { etat: 'session_expiree' | 'erreur_technique' }

/* Ce que le formulaire sait faire côté réseau. Les vraies fonctions sont
   branchées par FormulaireAjoutReel ; les tests en donnent de fausses. */
export type Envoi = {
  signer(): Promise<SignatureEnvoi | Echec>
  preparer(f: File): ReturnType<typeof reduirePhoto>
  televerser(b: Blob, s: SignatureEnvoi): Promise<string>
  publier(s: SaisieRealisation[]): Promise<ResultatAdmin | Echec>
}

const TITRE_MAX = 80
const LEGENDE_MAX = 300
const TROP_LONG = 'Ce texte est trop long.'
const MANQUE_NL = 'Écrivez aussi le texte en néerlandais.'
const LIMITE_PHOTOS = 20
const MESSAGE_LIMITE = `${LIMITE_PHOTOS} photos au plus par envoi.`
const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'
const QUITTER = 'Quitter cette page ? Vos photos ne sont pas encore publiées.'

const pluriel = (n: number) => (n > 1 ? `${n} photos` : '1 photo')

/* Les mêmes règles que le serveur, pour dire les erreurs avant tout envoi.
   Le serveur reste l'autorité. */
function verifier(p: SaisiePhoto, quota: boolean): ErreursPhoto {
  const e: ErreursPhoto = {}
  const titre = p.titre.trim()
  if (!titre) e.titre = 'Ajoutez un titre.'
  else if (titre.length > TITRE_MAX) e.titre = TROP_LONG
  if (p.legende.trim().length > LEGENDE_MAX) e.legende = TROP_LONG
  if (!p.surRealisations && !p.surService) e.destination = MESSAGE_DESTINATION
  if (quota) {
    const titreNl = p.titreNl.trim()
    if (!titreNl) e.titreNl = MANQUE_NL
    else if (titreNl.length > TITRE_MAX) e.titreNl = TROP_LONG
    const legendeNl = p.legendeNl.trim()
    /* Le serveur traduit la légende seulement si DeepL répond : sinon il la veut aussi. */
    if (!legendeNl && p.legende.trim()) e.legendeNl = MANQUE_NL
    else if (legendeNl.length > LEGENDE_MAX) e.legendeNl = TROP_LONG
  }
  return e
}

/* Le refus du serveur, ramené à la photo et au champ concernés. */
function erreurDeRefus(raison: string, p: SaisiePhoto): ErreursPhoto {
  if (raison === 'texte_manquant') return { titre: 'Ajoutez un titre.' }
  if (raison === 'texte_trop_long') return { titre: TROP_LONG }
  if (raison === 'nl_manquant') {
    /* Le champ néerlandais qui reste vide : le titre d'abord, sinon la légende. */
    return p.titreNl.trim() ? { legendeNl: MANQUE_NL } : { titreNl: MANQUE_NL }
  }
  if (raison === 'destination_manquante') return { destination: MESSAGE_DESTINATION }
  return { photo: RETENTER }
}

/* Les cases d'une nouvelle photo selon l'écran d'où l'on vient : la galerie,
   la page d'un service, ou rien de coché depuis le menu. */
function destinationDeVers(vers: Vers): { metier: MetierId; surRealisations: boolean; surService: boolean } {
  if (vers === null) return { metier: METIERS[0].id, surRealisations: false, surService: false }
  if (vers.liste === 'service') return { metier: vers.metier, surRealisations: false, surService: true }
  return { metier: METIERS[0].id, surRealisations: true, surService: false }
}

export function FormulaireAjout({
  traductionEpuisee,
  envoyer,
  vers,
  retour,
}: {
  traductionEpuisee: boolean
  envoyer: Envoi
  /** Où va la photo, d'après l'écran d'où l'on vient : coche les bonnes cases. */
  vers: Vers
  /** L'écran d'où l'on vient : en-tête et lien de l'écran de fin. */
  retour: Retour
}) {
  /* Le quota peut s'épuiser pendant la saisie : le serveur le dit au refus. */
  const [quota, setQuota] = useState(traductionEpuisee)
  const [photos, setPhotos] = useState<SaisiePhoto[]>([])
  const [erreurs, setErreurs] = useState<Record<number, ErreursPhoto>>({})
  const [phase, setPhase] = useState<'saisie' | 'envoi' | 'fini'>('saisie')
  const [progres, setProgres] = useState({ n: 0, total: 0, publication: false })
  const [probleme, setProbleme] = useState<'session' | 'technique' | 'limite' | 'fichier' | null>(null)
  const [publiees, setPubliees] = useState(0)
  /* Ce que le serveur a fait du néerlandais : la phrase de fin n'affirme que ce qui a eu lieu. */
  const [nlPublie, setNlPublie] = useState<NlPublication | undefined>(undefined)
  const prochainId = useRef(1)
  const enCours = useRef(false)
  /* Les photos déjà envoyées à Cloudinary : un nouvel essai ne les renvoie pas. */
  const envoyees = useRef(new Map<number, string>())
  const apercus = useRef(new Set<string>())

  /* Les aperçus sont libérés à la fermeture de l'écran. */
  useEffect(() => {
    const ensemble = apercus.current
    return () => ensemble.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  useGarderSaisie(photos.length > 0 && phase !== 'fini', QUITTER)

  /* Avec plusieurs photos la page est longue : le premier message vient à l'écran. */
  const ecran = useRef<HTMLDivElement>(null)
  const amenerMessage = useAmener(() => ({ cible: ecran.current?.querySelector('[role="alert"]'), block: 'center' }))

  function liberer(url: string) {
    URL.revokeObjectURL(url)
    apercus.current.delete(url)
  }

  function ajouter(fichiers: File[]) {
    if (photos.length + fichiers.length > LIMITE_PHOTOS) {
      setProbleme('limite')
      amenerMessage()
      return
    }
    setProbleme((p) => (p === 'limite' || p === 'fichier' ? null : p))
    const nouvelles = fichiers.map((fichier): SaisiePhoto => {
      const apercu = URL.createObjectURL(fichier)
      apercus.current.add(apercu)
      return {
        id: prochainId.current++,
        fichier,
        apercu,
        titre: '',
        legende: '',
        ...destinationDeVers(vers),
        titreNl: '',
        legendeNl: '',
      }
    })
    setPhotos((avant) => [...avant, ...nouvelles])
  }

  const survol = useDepotPhotos((deposees) => {
    if (phase !== 'saisie') return
    if (deposees.length > 0) return ajouter(deposees)
    setProbleme('fichier')
    amenerMessage()
  })

  function retirer(p: SaisiePhoto) {
    liberer(p.apercu)
    envoyees.current.delete(p.id)
    setPhotos((avant) => avant.filter((x) => x.id !== p.id))
    setProbleme((x) => (x === 'limite' ? null : x))
    setErreurs((avant) => {
      const reste = { ...avant }
      delete reste[p.id]
      return reste
    })
  }

  function modifier(id: number, champs: Partial<SaisiePhoto>) {
    setPhotos((avant) => avant.map((x) => (x.id === id ? { ...x, ...champs } : x)))
    /* L'erreur d'un champ disparaît dès qu'on le retouche. */
    setErreurs((avant) => (avant[id] ? { ...avant, [id]: {} } : avant))
  }

  function recommencer() {
    photos.forEach((p) => liberer(p.apercu))
    envoyees.current.clear()
    setPhotos([])
    setErreurs({})
    setProbleme(null)
    setPhase('saisie')
  }

  async function publier() {
    if (enCours.current) return
    setProbleme(null)
    if (photos.length > LIMITE_PHOTOS) {
      setProbleme('limite')
      return
    }
    const trouvees = Object.fromEntries(photos.map((p) => [p.id, verifier(p, quota)]))
    setErreurs(trouvees)
    if (Object.values(trouvees).some((e) => Object.keys(e).length > 0)) return amenerMessage()

    enCours.current = true
    const total = photos.length
    setPhase('envoi')
    setProgres({ n: 1, total, publication: false })
    try {
      const aEnvoyer = photos.filter((p) => !envoyees.current.has(p.id))
      if (aEnvoyer.length > 0) {
        const signature = await envoyer.signer()
        if ('etat' in signature) {
          setProbleme(signature.etat === 'session_expiree' ? 'session' : 'technique')
          setPhase('saisie')
          return
        }
        for (const [i, p] of aEnvoyer.entries()) {
          setProgres({ n: total - aEnvoyer.length + i + 1, total, publication: false })
          const prete = await envoyer.preparer(p.fichier)
          if (prete.etat === 'trop_lourde') {
            setErreurs({ [p.id]: { photo: 'Cette photo dépasse 10 Mo, même réduite. Choisissez-en une autre.' } })
            setPhase('saisie')
            return
          }
          envoyees.current.set(p.id, await envoyer.televerser(prete.envoi, signature))
        }
      }

      setProgres({ n: total, total, publication: true })
      const r = await envoyer.publier(
        photos.map((p) => ({
          publicId: envoyees.current.get(p.id)!,
          metier: p.metier,
          titreFr: p.titre,
          legendeFr: p.legende,
          surRealisations: p.surRealisations,
          surService: p.surService,
          ...(quota ? { titreNl: p.titreNl, legendeNl: p.legendeNl } : {}),
        })),
      )
      if (r.etat === 'ok') {
        photos.forEach((p) => liberer(p.apercu))
        setPubliees(total)
        setNlPublie(r.nl)
        setPhase('fini')
      } else if (r.etat === 'session_expiree') {
        setProbleme('session')
        setPhase('saisie')
      } else if (r.etat === 'refuse') {
        const cible = r.index !== undefined ? photos[r.index] : undefined
        if (r.raison === 'nl_manquant') setQuota(true)
        if (cible) setErreurs({ [cible.id]: erreurDeRefus(r.raison, cible) })
        else setProbleme('technique')
        setPhase('saisie')
      } else {
        setProbleme('technique')
        setPhase('saisie')
      }
    } catch (e) {
      unstable_rethrow(e)
      /* Réseau coupé, site redéployé : la saisie reste, on propose de réessayer. */
      console.error("La publication a échoué.", e)
      setProbleme('technique')
      setPhase('saisie')
    } finally {
      enCours.current = false
      amenerMessage()
    }
  }

  const refuse = Object.values(erreurs).some((e) => e.photo || e.destination || e.titre || e.titreNl || e.legende || e.legendeNl)

  return (
    <div ref={ecran} className={classeEcran}>
      <EnteteAdmin retour={retour} />

      {phase === 'envoi' && (
        <main className={`flex flex-col gap-[18px] px-6 pt-[120px] ${classeMessage}`}>
          <h1 className="titre m-0 text-[30px] leading-[1.1] lg:text-[36px]">Publication…</h1>
          <p role="status" className="m-0 text-base text-texte">
            {progres.publication
              ? 'Mise en ligne des photos. Gardez cette page ouverte.'
              : `Envoi de la photo ${progres.n} sur ${progres.total}. Gardez cette page ouverte.`}
          </p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round((progres.n / progres.total) * 100)}
            aria-label="Avancement de la publication"
            className="h-2 overflow-hidden rounded-[4px] bg-bordure"
          >
            <div className="h-full bg-rouge" style={{ width: `${Math.round((progres.n / progres.total) * 100)}%` }} />
          </div>
        </main>
      )}

      {phase === 'fini' && (
        <main className={`flex flex-col gap-5 px-6 pt-24 ${classeMessage}`}>
          <span className="flex size-14 items-center justify-center rounded-coin bg-rouge">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
          <h1 className="titre m-0 text-[30px] leading-[1.1] lg:text-[36px]">{pluriel(publiees)} publiée{publiees > 1 ? 's' : ''}</h1>
          <p className="m-0 text-base leading-normal text-texte">
            {publiees > 1 ? 'Elles sont sur le site, en premier dans leur liste.' : 'Elle est sur le site, en premier dans sa liste.'}
            {nlPublie === 'traduit' && ' Le néerlandais a été traduit tout seul.'}
            {nlPublie === 'a_verifier' && ` Vérifiez le néerlandais ${publiees > 1 ? 'dans les fiches' : 'dans la fiche'}.`}
          </p>
          <Link href={retour.href} className={`${classeBoutonPlein} no-underline`}>
            {retour.cible === 'menu' ? 'Retour au menu' : `Voir la page ${retour.libelle}`}
          </Link>
          <button
            type="button"
            onClick={recommencer}
            className="min-h-[52px] cursor-pointer rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white"
          >
            Ajouter d&apos;autres photos
          </button>
        </main>
      )}

      {phase === 'saisie' && (
        <>
          <main className="flex flex-col gap-5 px-5 pt-6 lg:gap-6 lg:p-0">
            <div className="flex flex-col gap-1.5 lg:mb-2">
              <h1 className="titre m-0 text-[32px] leading-[1.05] lg:text-[44px]">Ajouter des réalisations</h1>
              <p className="m-0 text-[15px] leading-normal text-texte lg:text-base">
                {quota
                  ? 'Écrivez le texte en français et en néerlandais.'
                  : 'Écrivez en français : le néerlandais se fait tout seul.'}
              </p>
            </div>

            {quota && (
              <div role="status" className="flex gap-3 rounded-coin border border-[#f2a0a0] bg-surface px-4 py-3.5">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f2a0a0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px flex-none">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5M12 16.5v.5" />
                </svg>
                <p className="m-0 text-[15px] leading-[1.45] text-white">
                  La traduction automatique n&apos;est plus disponible : écrivez aussi le texte en néerlandais.
                </p>
              </div>
            )}

            {probleme === 'session' && (
              <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                Votre session a expiré.{' '}
                <Link href="/admin/connexion" className="underline underline-offset-2">
                  Reconnectez-vous.
                </Link>
              </p>
            )}
            {(probleme === 'limite' || probleme === 'fichier') && (
              <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                {probleme === 'limite' ? MESSAGE_LIMITE : PAS_UNE_PHOTO}
              </p>
            )}
            {probleme === 'technique' && (
              <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                {RETENTER}
              </p>
            )}

            <ChoixPhotos plusieurs compact={photos.length > 0} survol={survol} onChoix={ajouter} />

            {photos.length > 0 && (
              <p className="m-0 text-sm font-medium tracking-[0.04em] text-texte-2 uppercase">
                {photos.length} photo{photos.length > 1 ? 's' : ''} choisie{photos.length > 1 ? 's' : ''}
              </p>
            )}

            {photos.map((p, i) => (
              <CarteAjout
                key={p.id}
                p={p}
                numero={i + 1}
                total={photos.length}
                quota={quota}
                erreurs={erreurs[p.id] ?? {}}
                modifier={(champs) => modifier(p.id, champs)}
                retirer={() => retirer(p)}
              />
            ))}
          </main>

          {photos.length > 0 && (
            <div className="sticky bottom-0 mt-6 bg-gradient-to-t from-noir from-[78%] to-transparent px-5 pt-4 pb-6 lg:flex lg:justify-end lg:px-0">
              <button type="button" onClick={publier} className={`${classeBoutonPlein} lg:w-auto lg:min-w-[300px] lg:px-8`}>
                {probleme === 'technique' && !refuse
                  ? 'Réessayer'
                  : `Publier ${photos.length > 1 ? `les ${photos.length} photos` : 'la photo'}`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
