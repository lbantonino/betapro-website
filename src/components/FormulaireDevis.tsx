'use client'

import Link from 'next/link'
import { startTransition, useActionState, useId, useMemo, useRef, useState } from 'react'
import { lienTelephone, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import { METIERS } from '@/content/metiers'
import { TEXTES, type CleErreur } from '@/content/textes'
import { MAX_PHOTOS } from '@/lib/demandes/validation'
import type { Resultat } from '@/lib/demandes/traiter'
import type { Langue } from '@/lib/i18n'
import { televerserPhoto } from '@/lib/photos/televerser'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { chemin } from '@/lib/routes'
import { actionSure } from './actionSure'
import { Champ } from './Champ'
import { attendreJeton, CHAMP_JETON, oublierJeton, Turnstile } from './Turnstile'

type Props = {
  coordonnees: Coordonnees
  langue: Langue
  action: (precedent: Resultat | null, fd: FormData) => Promise<Resultat>
  signer: (idDemande: string, nombre: number, jeton: string) => Promise<SignatureEnvoi[]>
  televerser?: (fichier: File, s: SignatureEnvoi) => Promise<string>
}

const TAILLE_MAX = 10 * 1024 * 1024
const FORMATS = 'image/jpeg,image/png,image/webp,image/heic,image/heif'

/* La demande de devis : coordonnées, commune, types de travaux, description
   et jusqu'à 5 photos. Les photos partent directement du navigateur vers
   Cloudinary (une signature chacune), puis la demande part avec leurs
   identifiants. L'anti-robot est vérifié deux fois, avec deux jetons : pour
   obtenir les signatures, puis pour la demande. */
export function FormulaireDevis({ langue, coordonnees, action, signer, televerser = televerserPhoto }: Props) {
  const t = TEXTES[langue]
  const f = t.formulaire
  const d = t.devis
  const id = useId()
  const [resultat, envoyer, enCours] = useActionState(useMemo(() => actionSure(action), [action]), null)
  const [verification, setVerification] = useState(false)
  const [fichiers, setFichiers] = useState<File[]>([])
  const [erreurPhotos, setErreurPhotos] = useState<CleErreur | null>(null)
  const [progression, setProgression] = useState<{ fait: number; total: number } | null>(null)
  const [echecPhoto, setEchecPhoto] = useState(false)
  const [jetonsServis, setJetonsServis] = useState(0)
  const idDemande = useRef<string | null>(null)
  // Une photo déjà envoyée ne repart pas si la demande est corrigée puis renvoyée.
  const envoyees = useRef(new Map<File, string>())

  const erreurs = resultat?.etat === 'erreurs' ? resultat.erreurs : {}
  const messageErreur = (champ: string) => (erreurs[champ] ? t.erreurs[erreurs[champ]] : undefined)
  const occupe = enCours || verification || progression !== null
  const tel = lienTelephone(coordonnees)

  function choisirPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const nouveaux = Array.from(e.target.files ?? [])
    e.target.value = ''
    const legers = nouveaux.filter((fichier) => fichier.size <= TAILLE_MAX)
    const candidats = [...fichiers, ...legers]
    setFichiers(candidats.slice(0, MAX_PHOTOS))
    if (legers.length < nouveaux.length) setErreurPhotos('photo_trop_lourde')
    else if (candidats.length > MAX_PHOTOS) setErreurPhotos('trop_de_photos')
    else setErreurPhotos(null)
    setEchecPhoto(false)
  }

  function retirer(fichier: File) {
    setFichiers((liste) => liste.filter((x) => x !== fichier))
    setErreurPhotos(null)
    setEchecPhoto(false)
  }

  async function jetonDe(formulaire: HTMLFormElement): Promise<string> {
    setVerification(true)
    try {
      return await attendreJeton(formulaire)
    } finally {
      setVerification(false)
    }
  }

  async function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formulaire = e.currentTarget
    setEchecPhoto(false)
    // Le jeton d'abord : sans lui, les photos partiraient pour une demande refusée.
    const jeton = await jetonDe(formulaire)
    const fd = new FormData(formulaire)
    idDemande.current ??= crypto.randomUUID()
    fd.set('id', idDemande.current)

    const aEnvoyer = fichiers.filter((fichier) => !envoyees.current.has(fichier))
    if (aEnvoyer.length > 0) {
      setProgression({ fait: fichiers.length - aEnvoyer.length, total: fichiers.length })
      try {
        let signatures: SignatureEnvoi[]
        try {
          signatures = await signer(idDemande.current, aEnvoyer.length, jeton)
        } finally {
          oublierJeton(formulaire)
          setJetonsServis((n) => n + 1)
        }
        for (const [i, fichier] of aEnvoyer.entries()) {
          envoyees.current.set(fichier, await televerser(fichier, signatures[i]))
          setProgression((p) => (p ? { ...p, fait: p.fait + 1 } : p))
        }
      } catch {
        setEchecPhoto(true)
        return
      } finally {
        setProgression(null)
      }
      fd.set(CHAMP_JETON, await jetonDe(formulaire))
    }
    for (const fichier of fichiers) fd.append('photos', envoyees.current.get(fichier)!)
    startTransition(() => envoyer(fd))
  }

  if (resultat?.etat === 'succes') {
    return (
      <div role="status" className="mt-9 rounded-coin border-l-[3px] border-rouge bg-noir/40 p-6">
        <p className="titre m-0 text-[26px] leading-tight">{d.succesTitre}</p>
        <p className="mt-3 mb-0 text-[17px] leading-relaxed">{d.succes}</p>
      </div>
    )
  }

  const idTravauxErreur = `${id}-travaux-erreur`
  const idPhotosAide = `${id}-photos-aide`
  const idPhotosErreur = `${id}-photos-erreur`

  return (
    <form onSubmit={soumettre} noValidate className="mt-10 grid grid-cols-1 gap-10">
      <input type="hidden" name="langue" value={langue} />
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Site web
          <input type="text" name="site_web" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <Partie numero={1} titre={d.parties[0]}>
      <Champ id={`${id}-nom`} libelle={f.nom} erreur={messageErreur('nom')}>
        {(a) => (
          <input
            {...a}
            name="nom"
            type="text"
            autoComplete="name"
            maxLength={80}
            placeholder={f.placeholderNom}
            className="champ"
          />
        )}
      </Champ>
      <Champ id={`${id}-telephone`} libelle={f.telephone} erreur={messageErreur('telephone')}>
        {(a) => (
          <input
            {...a}
            name="telephone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={30}
            placeholder={f.placeholderTelephone}
            className="champ"
          />
        )}
      </Champ>
      <Champ id={`${id}-email`} libelle={f.email} erreur={messageErreur('email')}>
        {(a) => <input {...a} name="email" type="email" autoComplete="email" maxLength={254} className="champ" />}
      </Champ>
      <Champ id={`${id}-commune`} libelle={d.commune} erreur={messageErreur('commune')}>
        {(a) => (
          <input {...a} name="commune" type="text" autoComplete="address-level2" maxLength={80} className="champ" />
        )}
      </Champ>
      </Partie>

      <Partie numero={2} titre={d.parties[1]}>

      <fieldset
        aria-describedby={erreurs.travaux ? idTravauxErreur : undefined}
        className="col-span-full m-0 min-w-0 border-0 p-0"
      >
        <legend className="mb-3 p-0 text-[15px] font-medium text-white">{d.travaux}</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {[...METIERS.map((m) => ({ id: m.id, nom: m.nom[langue] })), { id: 'autre', nom: t.travauxAutre }].map(
            (option) => (
              <label
                key={option.id}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-coin border border-bordure-champ bg-champ px-3.5 text-[15px] leading-tight text-texte transition-colors select-none hover:border-white/50 has-[:checked]:border-rouge has-[:checked]:bg-rouge/15 has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white"
              >
                <input
                  type="checkbox"
                  name="travaux"
                  value={option.id}
                  className="size-[18px] shrink-0 cursor-pointer accent-rouge focus-visible:outline-none"
                />
                {option.nom}
              </label>
            ),
          )}
        </div>
        {erreurs.travaux && (
          <p id={idTravauxErreur} className="m-0 mt-2 text-sm text-[#f2a0a0]">
            {t.erreurs[erreurs.travaux]}
          </p>
        )}
      </fieldset>

      <Champ
        id={`${id}-description`}
        libelle={d.description}
        erreur={messageErreur('description')}
        className="col-span-full"
      >
        {(a) => <textarea {...a} name="description" rows={6} maxLength={3000} className="champ py-3" />}
      </Champ>
      </Partie>

      <Partie numero={3} titre={d.parties[2]}>

      <div className="col-span-full flex flex-col gap-2">
        <label htmlFor={`${id}-photos`} className="text-[15px] font-medium text-white">
          {d.photos}
        </label>
        <input
          id={`${id}-photos`}
          type="file"
          multiple
          accept={FORMATS}
          onChange={choisirPhotos}
          disabled={occupe || fichiers.length >= MAX_PHOTOS}
          aria-invalid={erreurPhotos ? true : undefined}
          aria-describedby={[idPhotosAide, erreurPhotos ? idPhotosErreur : null].filter(Boolean).join(' ')}
          className="peer sr-only"
        />
        <label
          htmlFor={`${id}-photos`}
          aria-hidden="true"
          className="flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-3 rounded-coin border border-dashed border-bordure-champ bg-champ px-4 text-center text-[15px] font-semibold text-white transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white peer-disabled:cursor-not-allowed peer-disabled:opacity-50 hover:border-white"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-rouge">
            <rect x="3" y="5" width="18" height="15" rx="2" />
            <circle cx="12" cy="12.5" r="3.5" />
            <path d="M8.5 5 10 3h4l1.5 2" />
          </svg>
          {d.ajouterPhotos}
        </label>
        <p id={idPhotosAide} className="m-0 text-sm text-texte-2">
          {d.aidePhotos}
        </p>
        {erreurPhotos && (
          <p id={idPhotosErreur} className="m-0 text-sm text-[#f2a0a0]">
            {t.erreurs[erreurPhotos]}
          </p>
        )}
        {erreurs.photos && <p className="m-0 text-sm text-[#f2a0a0]">{t.erreurs[erreurs.photos]}</p>}
        {fichiers.length > 0 && (
          <ul className="m-0 mt-1 grid list-none gap-1 p-0">
            {fichiers.map((fichier) => (
              <li
                key={`${fichier.name}-${fichier.size}-${fichier.lastModified}`}
                className="flex min-h-11 items-center justify-between gap-4 rounded-coin bg-champ pl-3.5 text-[15px]"
              >
                <span className="min-w-0 truncate">{fichier.name}</span>
                <button
                  type="button"
                  onClick={() => retirer(fichier)}
                  disabled={occupe}
                  aria-label={`${d.retirer} ${fichier.name}`}
                  className="min-h-11 shrink-0 px-2 text-[14px] font-semibold text-texte-2 underline underline-offset-4 hover:text-white"
                >
                  {d.retirer}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      </Partie>

      <Turnstile langue={langue} reinitialiser={resultat?.etat === 'refuse' ? resultat : null} servis={jetonsServis} />

      {progression && (
        <div className="col-span-full">
          <p className="m-0 mb-2 text-[15px]" aria-live="polite">
            {d.progression.replace('{fait}', String(progression.fait)).replace('{total}', String(progression.total))}
          </p>
          <progress
            value={progression.fait}
            max={progression.total}
            className="block h-1.5 w-full appearance-none bg-bordure [&::-moz-progress-bar]:bg-rouge [&::-webkit-progress-bar]:bg-bordure [&::-webkit-progress-value]:bg-rouge"
          />
        </div>
      )}

      {echecPhoto && (
        <p role="alert" className="col-span-full m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
          {t.erreurs.envoi_photo_echoue}
        </p>
      )}

      {resultat?.etat === 'refuse' && (
        <p role="alert" className="col-span-full m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
          {t.erreurs[resultat.raison]}{' '}
          {tel ? (
            <a href={tel} className="font-semibold text-white">
              {telephoneAffiche(coordonnees)}
            </a>
          ) : (
            telephoneAffiche(coordonnees)
          )}
        </p>
      )}

      <button
        type="submit"
        disabled={occupe}
        className="min-h-[56px] cursor-pointer rounded-coin bg-rouge px-10 text-base font-semibold text-white transition-colors hover:bg-rouge-survol disabled:cursor-wait disabled:opacity-70 md:justify-self-end"
      >
        {verification ? t.boutons.verification : occupe ? t.boutons.envoi : t.boutons.demanderDevis}
      </button>

      <p className="col-span-full m-0 text-sm text-texte-2">
        {f.donnees}{' '}
        <Link href={chemin('confidentialite', langue)} className="text-texte underline hover:text-white">
          {f.lienConfidentialite}
        </Link>
        .
      </p>
    </form>
  )
}

/* Une partie du formulaire : son numéro et son titre à gauche sur grand
   écran (au-dessus sur téléphone), ses champs à droite. */
function Partie({ numero, titre, children }: { numero: number; titre: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 grid min-w-0 gap-6 border-0 border-t border-bordure p-0 pt-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-10">
      <legend className="titre float-left flex items-center gap-3.5 self-start p-0 text-[20px] leading-tight tracking-[0.02em]">
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-coin bg-rouge text-[18px]">
          {numero}
        </span>
        {titre}
      </legend>
      <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}
