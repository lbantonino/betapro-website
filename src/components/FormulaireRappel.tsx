'use client'

import Link from 'next/link'
import { startTransition, useActionState, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { lienTelephone, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Resultat } from '@/lib/demandes/traiter'
import type { Langue } from '@/lib/i18n'
import { MOMENTS, type Moment } from '@/lib/rappel/config'
import { joursProposes, libelleJour, momentsProposes } from '@/lib/rappel/jours'
import { chemin } from '@/lib/routes'
import { actionSure } from './actionSure'
import { Champ } from './Champ'
import { attendreJeton, Turnstile } from './Turnstile'

type Props = {
  coordonnees: Coordonnees
  langue: Langue
  variante: 'accueil' | 'contact'
  action: (precedent: Resultat | null, fd: FormData) => Promise<Resultat>
  horloge?: () => Date
}

const maintenant = () => new Date()
const sAbonner = () => () => undefined
const CHAMPS_PRECISIONS = ['travaux', 'message', 'email']

/* Le formulaire « Être rappelé » : jour, moment, nom, téléphone, et des
   précisions facultatives. Les jours se calculent dans le navigateur, à
   l'heure où le visiteur ouvre la page, jamais à l'heure du build. */
export function FormulaireRappel({ langue, coordonnees, variante, action, horloge = maintenant }: Props) {
  const t = TEXTES[langue]
  const f = t.formulaire
  const id = useId()
  const [resultat, envoyer, enCours] = useActionState(useMemo(() => actionSure(action), [action]), null)
  const [verification, setVerification] = useState(false)
  const monte = useSyncExternalStore(sAbonner, () => true, () => false)
  const [jourChoisi, setJourChoisi] = useState('')
  const [momentChoisi, setMomentChoisi] = useState<Moment | ''>('')
  const [precisionsOuvertes, setPrecisionsOuvertes] = useState(variante === 'contact')
  const idDemande = useRef<string | null>(null)

  // Recalculés à chaque rendu (le calcul est léger) : si l'heure tourne
  // pendant que le visiteur remplit le formulaire, la liste suit.
  const jours = monte ? joursProposes(horloge()) : null
  const jour = jours?.includes(jourChoisi) ? jourChoisi : (jours?.[0] ?? '')
  const moments = jour ? momentsProposes(jour, horloge()) : []
  // Par défaut le soir, comme sur la maquette : c'est le dernier moment, donc
  // toujours proposé quand un autre l'est.
  const moment = moments.includes(momentChoisi as Moment) ? momentChoisi : (moments.at(-1) ?? '')

  const erreurs = resultat?.etat === 'erreurs' ? resultat.erreurs : {}
  const messageErreur = (champ: string) => (erreurs[champ] ? t.erreurs[erreurs[champ]] : undefined)
  const precisions = precisionsOuvertes || CHAMPS_PRECISIONS.some((c) => c in erreurs)
  const tel = lienTelephone(coordonnees)

  async function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formulaire = e.currentTarget
    setVerification(true)
    try {
      await attendreJeton(formulaire)
    } finally {
      setVerification(false)
    }
    const fd = new FormData(formulaire)
    // Le même identifiant pour chaque nouvel essai : un double envoi ne
    // crée qu'une demande.
    idDemande.current ??= crypto.randomUUID()
    fd.set('id', idDemande.current)
    startTransition(() => envoyer(fd))
  }

  if (resultat?.etat === 'succes') {
    const phrase = t.rappel.succes
      .replace('{jour}', libelleJour(jour, langue, false))
      .replace('{moment}', moment ? t.moments[moment] : '')
    return (
      <div role="status" className="mt-9 rounded-coin border-l-[3px] border-rouge bg-noir/40 p-6">
        <p className="titre m-0 text-[26px] leading-tight">{t.rappel.succesTitre}</p>
        <p className="mt-3 mb-0 text-[17px] leading-relaxed">{phrase}</p>
      </div>
    )
  }

  return (
    <form onSubmit={soumettre} noValidate className="mt-9 grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2">
      <input type="hidden" name="langue" value={langue} />
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Site web
          <input type="text" name="site_web" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <fieldset className="col-span-full m-0 grid min-w-0 grid-cols-1 gap-5 border-0 p-0 sm:grid-cols-2">
        <Legende>{t.rappel.quand}</Legende>
      <Champ id={`${id}-jour`} libelle={t.rappel.jour} erreur={messageErreur('jour')}>
        {(a) =>
          jours ? (
            <select {...a} name="jour" value={jour} onChange={(e) => setJourChoisi(e.target.value)} className="champ">
              {jours.map((j) => (
                <option key={j} value={j}>
                  {libelleJour(j, langue)}
                </option>
              ))}
            </select>
          ) : (
            <select {...a} disabled className="champ">
              <option>{t.rappel.attente}</option>
            </select>
          )
        }
      </Champ>

      <Champ id={`${id}-moment`} libelle={t.rappel.moment} erreur={messageErreur('moment')}>
        {(a) => (
          <select
            {...a}
            name="moment"
            value={moment}
            disabled={!jours}
            onChange={(e) => setMomentChoisi(e.target.value as Moment)}
            className="champ"
          >
            {MOMENTS.filter((m) => moments.includes(m.id)).map((m) => (
              <option key={m.id} value={m.id}>
                {t.optionsMoments[m.id]}
              </option>
            ))}
          </select>
        )}
      </Champ>

      </fieldset>

      <fieldset className="col-span-full m-0 grid min-w-0 grid-cols-1 gap-5 border-0 p-0 sm:grid-cols-2">
        <Legende>{t.rappel.qui}</Legende>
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

      </fieldset>

      <div className="col-span-full">
        <button
          type="button"
          aria-expanded={precisions}
          aria-controls={`${id}-precisions`}
          onClick={() => setPrecisionsOuvertes((o) => !o)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-medium text-white hover:text-white/80"
        >
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-coin border border-bordure-champ text-[18px] leading-none"
          >
            <span className={`block transition-transform duration-200 ${precisions ? 'rotate-45' : ''}`}>+</span>
          </span>
          {t.rappel.precisions}
        </button>
      </div>

      {precisions && (
        <div id={`${id}-precisions`} className="col-span-full grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Champ id={`${id}-travaux`} libelle={f.travaux} erreur={messageErreur('travaux')}>
            {(a) => (
              <select {...a} name="travaux" defaultValue="" className="champ">
                <option value="">{f.choisir}</option>
                {METIERS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom[langue]}
                  </option>
                ))}
                <option value="autre">{t.travauxAutre}</option>
              </select>
            )}
          </Champ>
          <Champ id={`${id}-email`} libelle={f.email} aide={t.rappel.aideEmail} erreur={messageErreur('email')}>
            {(a) => <input {...a} name="email" type="email" autoComplete="email" maxLength={254} className="champ" />}
          </Champ>
          <Champ
            id={`${id}-message`}
            libelle={f.message}
            erreur={messageErreur('message')}
            className="col-span-full"
          >
            {(a) => <textarea {...a} name="message" rows={4} maxLength={1000} className="champ py-3" />}
          </Champ>
        </div>
      )}

      <Turnstile langue={langue} reinitialiser={resultat?.etat === 'refuse' ? resultat : null} />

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
        disabled={enCours || verification || !jours}
        className="col-span-full min-h-[54px] cursor-pointer rounded-coin bg-rouge text-base font-semibold text-white transition-colors hover:bg-rouge-survol disabled:cursor-wait disabled:opacity-70"
      >
        {enCours ? t.boutons.envoi : verification ? t.boutons.verification : t.boutons.demanderRappel}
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

/* Le titre d'un groupe de champs : un trait rouge, puis le nom du groupe. */
function Legende({ children }: { children: React.ReactNode }) {
  return (
    <legend className="titre float-left col-span-full mb-1 flex w-full items-center gap-3 p-0 text-[17px] tracking-[0.04em]">
      <span aria-hidden="true" className="h-[3px] w-6 bg-rouge" />
      {children}
    </legend>
  )
}
