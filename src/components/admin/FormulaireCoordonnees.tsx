'use client'

import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'
import type { Coordonnees } from '@/content/entreprise'
import type { Retour as RetourEcran } from '@/lib/admin/ecrans'
import type { ResultatCoordonnees, SaisieCoordonnees } from '@/lib/coordonnees/enregistrer'
import { formaterTelephone, telephoneBelge } from '@/lib/telephone'
import { classeBoutonPlein } from './CadreAdmin'
import { EnteteAdmin } from './EnteteAdmin'
import { classeEcran } from './gabarits'

/* Les coordonnées affichées aujourd'hui sur le site, et l'état du néerlandais des horaires. */
export type Actuelles = Coordonnees & { horairesNlAVerifier: boolean }

type Retour = ResultatCoordonnees | { etat: 'session_expiree' } | { etat: 'erreur_technique' }

const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'
const EXEMPLE = 'Écrivez un numéro belge, par exemple 0470 12 34 56.'
const MESSAGES: Record<Extract<ResultatCoordonnees, { etat: 'refuse' }>['raison'], string> = {
  telephone_invalide: `Ce numéro de téléphone n’est pas valable. ${EXEMPLE}`,
  whatsapp_invalide: `Ce numéro WhatsApp n’est pas valable. ${EXEMPLE}`,
  email_invalide: 'Écrivez une adresse e-mail valide, elle est affichée sur le site.',
  code_postal_invalide: 'Le code postal a quatre chiffres, par exemple 1700.',
  texte_manquant: 'Remplissez la commune et les horaires.',
  texte_trop_long: 'Un texte est trop long : 120 caractères au plus par champ.',
  nl_manquant: 'Écrivez aussi les horaires en néerlandais.',
}

const classeChamp =
  'min-h-[50px] w-full rounded-coin border border-bordure-champ bg-[#0e0d0d] px-3.5 text-base text-white focus:border-white focus:outline-none'
const classeAide = 'm-0 text-sm leading-[1.45] text-texte-2'

function Champ({ id, label, aide, children }: { id: string; label: string; aide?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[15px] font-medium text-white">
        {label}
      </label>
      {children}
      {aide && <p className={classeAide}>{aide}</p>}
    </div>
  )
}

export function FormulaireCoordonnees({
  actuelles,
  traductionEpuisee,
  enregistrer,
  retour,
}: {
  actuelles: Actuelles
  traductionEpuisee: boolean
  enregistrer: (s: SaisieCoordonnees) => Promise<Retour>
  /** L'écran d'où l'on vient : le menu, ou Contact. */
  retour: RetourEcran
}) {
  const montrer = (e164: string | null) => (e164 ? formaterTelephone(e164) : '')
  const [telephone, setTelephone] = useState(montrer(actuelles.telephoneE164))
  const [meme, setMeme] = useState(actuelles.whatsappE164 !== null && actuelles.whatsappE164 === actuelles.telephoneE164)
  const [whatsapp, setWhatsapp] = useState(meme ? '' : montrer(actuelles.whatsappE164))
  const [email, setEmail] = useState(actuelles.email)
  const [adresse, setAdresse] = useState(actuelles.adresse)
  const [codePostal, setCodePostal] = useState(actuelles.codePostal)
  const [commune, setCommune] = useState(actuelles.commune)
  const [horairesFr, setHorairesFr] = useState(actuelles.horaires.fr)
  /* null : le néerlandais n'a pas été touché, on montre celui de l'enregistrement (retraduit après un rafraîchissement). */
  const [nlSaisi, setNlSaisi] = useState<string | null>(null)
  const horairesNl = nlSaisi ?? actuelles.horaires.nl
  const [erreur, setErreur] = useState<string | 'session' | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [enregistre, setEnregistre] = useState(false)
  const enCoursRef = useRef(false)

  /* Toute modification efface le « Enregistré » : il ne parle plus de ce qui est à l'écran. */
  const modifier = (f: (v: string) => void) => (e: { target: { value: string } }) => {
    f(e.target.value)
    setEnregistre(false)
  }

  async function valider() {
    if (enCoursRef.current) return
    setErreur(null)
    setEnregistre(false)
    // Le serveur reste l'autorité : on prévient seulement tout de suite d'un numéro impossible.
    if (!telephoneBelge(telephone)) return setErreur(MESSAGES.telephone_invalide)
    if (!meme && whatsapp.trim() !== '' && !telephoneBelge(whatsapp)) return setErreur(MESSAGES.whatsapp_invalide)

    enCoursRef.current = true
    setEnCours(true)
    try {
      const r = await enregistrer({
        telephone,
        whatsappMemeNumero: meme,
        whatsapp: meme ? '' : whatsapp,
        email,
        adresse,
        codePostal,
        commune,
        horairesFr,
        horairesNl,
      })
      if (r.etat === 'ok') {
        setNlSaisi(null)
        setEnregistre(true)
        return
      }
      if (r.etat === 'session_expiree') return setErreur('session')
      if (r.etat === 'refuse') return setErreur(MESSAGES[r.raison])
      setErreur(RETENTER)
    } catch (e) {
      unstable_rethrow(e)
      /* Réseau coupé, site redéployé : la saisie reste, on peut réessayer. */
      console.error('L’enregistrement des coordonnées a échoué.', e)
      setErreur(RETENTER)
    } finally {
      enCoursRef.current = false
      setEnCours(false)
    }
  }

  return (
    <div className={classeEcran}>
      <EnteteAdmin retour={retour} />

      <main className="flex flex-col gap-6 px-5 pt-6 pb-9 lg:max-w-[1040px] lg:gap-10 lg:p-0">
        <div className="flex flex-col gap-1.5">
          <h1 className="titre m-0 text-[34px] leading-[1.05] lg:text-[44px]">Mes coordonnées</h1>
          <p className="m-0 text-[15px] leading-[1.45] text-texte lg:text-base">Ce que les clients voient sur le site : téléphone, e-mail, adresse et horaires.</p>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void valider()
          }}
          className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:gap-y-9"
        >
          <div className="flex flex-col gap-5">
            <Champ id="telephone" label="Téléphone">
              <input id="telephone" type="tel" inputMode="tel" autoComplete="off" value={telephone} onChange={modifier(setTelephone)} className={classeChamp} />
            </Champ>

            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-medium text-white">
              <input
                type="checkbox"
                checked={meme}
                onChange={(e) => {
                  setMeme(e.target.checked)
                  setEnregistre(false)
                }}
                className="size-5 flex-none accent-rouge"
              />
              WhatsApp sur le même numéro
            </label>

            {!meme && (
              <Champ id="whatsapp" label="WhatsApp" aide="Ce numéro doit avoir WhatsApp.">
                <input id="whatsapp" type="tel" inputMode="tel" autoComplete="off" value={whatsapp} onChange={modifier(setWhatsapp)} className={classeChamp} />
              </Champ>
            )}

            <Champ
              id="email"
              label="E-mail affiché"
              aide="C'est l'adresse affichée sur le site. Vos demandes de devis arrivent toujours à la même adresse qu'aujourd'hui."
            >
              <input id="email" type="email" inputMode="email" autoComplete="off" value={email} onChange={modifier(setEmail)} className={classeChamp} />
            </Champ>
          </div>

          <div className="flex flex-col gap-5">
            <Champ id="adresse" label="Rue et numéro">
              <input id="adresse" type="text" autoComplete="off" value={adresse} onChange={modifier(setAdresse)} className={classeChamp} />
            </Champ>

            <div className="grid grid-cols-[120px_1fr] gap-3">
              <Champ id="code-postal" label="Code postal">
                <input id="code-postal" type="text" inputMode="numeric" autoComplete="off" value={codePostal} onChange={modifier(setCodePostal)} className={classeChamp} />
              </Champ>
              <Champ id="commune" label="Commune">
                <input id="commune" type="text" autoComplete="off" value={commune} onChange={modifier(setCommune)} className={classeChamp} />
              </Champ>
            </div>

            <Champ id="horaires-fr" label="Horaires">
              <input id="horaires-fr" type="text" autoComplete="off" value={horairesFr} onChange={modifier(setHorairesFr)} className={classeChamp} />
            </Champ>

            <Champ
              id="horaires-nl"
              label="Horaires en néerlandais"
              aide={
                traductionEpuisee
                  ? 'La traduction automatique n’est plus disponible : écrivez aussi les horaires en néerlandais.'
                  : 'Si vous changez les horaires et pas cette ligne, elle est traduite toute seule.'
              }
            >
              <input
                id="horaires-nl"
                type="text"
                autoComplete="off"
                value={horairesNl}
                onChange={(e) => {
                  setNlSaisi(e.target.value)
                  setEnregistre(false)
                }}
                className={classeChamp}
              />
              {actuelles.horairesNlAVerifier && (
                <p className="m-0 text-sm font-medium text-[#f2c14e]">Traduction à vérifier</p>
              )}
            </Champ>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-2 lg:flex-row lg:items-center lg:gap-6 lg:border-t lg:border-bordure lg:pt-7">
            {erreur === 'session' && (
              <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                Votre session a expiré.{' '}
                <Link href="/admin/connexion" className="underline underline-offset-2">
                  Reconnectez-vous.
                </Link>
              </p>
            )}
            {erreur && erreur !== 'session' && (
              <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
                {erreur}
              </p>
            )}
            <button type="submit" disabled={enCours} className={`${classeBoutonPlein} lg:order-first lg:w-[240px] lg:flex-none`}>
              Enregistrer
            </button>
            {enregistre && (
              <p role="status" className="m-0 text-center text-[15px] text-white">
                Enregistré. Le site est à jour dans moins d’une minute.
              </p>
            )}
          </div>
        </form>
      </main>
    </div>
  )
}
