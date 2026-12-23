'use client'

import { startTransition, useActionState, useId, useMemo, useState } from 'react'
import { actionAdminSure } from './actionAdmin'
import { classeBoutonPlein, Panneau, Titre } from './CadreAdmin'
import { attendreJeton, Turnstile } from '@/components/Turnstile'

export type ResultatConnexion = {
  etat: 'message' | 'anti_spam' | 'trop_de_demandes' | 'erreur_technique'
}

type Props = {
  action: (precedent: ResultatConnexion | null, fd: FormData) => Promise<ResultatConnexion>
}

const ERREURS = {
  anti_spam: 'La vérification anti-spam a échoué. Réessayez.',
  trop_de_demandes: 'Trop d’essais. Réessayez dans une heure.',
  erreur_technique: 'Un problème est survenu. Réessayez dans un instant.',
} as const

/* L'écran de connexion : l'adresse e-mail, puis le message unique, le même
   pour toute adresse, autorisée ou non. */
export function FormulaireConnexion({ action }: Props) {
  const id = useId()
  const [resultat, envoyer, enCours] = useActionState(useMemo(() => actionAdminSure(action), [action]), null)
  const [verification, setVerification] = useState(false)
  /* Le résultat devant lequel on a touché « Changer d'adresse » : un nouvel
     envoi donne un nouvel objet, donc le message revient. */
  const [ecarte, setEcarte] = useState<unknown>(null)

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
    startTransition(() => envoyer(fd))
  }

  if (resultat?.etat === 'message' && ecarte !== resultat) {
    return (
      <>
        <Panneau icone="courrier" titre="Regardez vos e-mails" role="status">
          <p className="m-0 text-base leading-normal text-white">
            Si cette adresse est autorisée, un lien vient de partir. Regardez aussi dans les courriers indésirables.
          </p>
          <p className="m-0 text-[15px] leading-normal text-texte-2">Le lien est valable 15 minutes et ne sert qu&apos;une fois.</p>
        </Panneau>
        <button
          type="button"
          onClick={() => setEcarte(resultat)}
          className="min-h-[52px] cursor-pointer rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white hover:border-white"
        >
          Changer d&apos;adresse
        </button>
      </>
    )
  }

  const erreur = resultat && resultat.etat !== 'message' ? ERREURS[resultat.etat] : null

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Titre>Connexion</Titre>
        <p className="m-0 text-base leading-normal">
          Recevez un lien de connexion par e-mail. Aucun mot de passe à retenir.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-email`} className="text-[15px] font-medium text-white">
          Votre adresse e-mail
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nom@exemple.be"
          required
          maxLength={254}
          className="champ min-h-[52px]"
        />
      </div>

      <Turnstile langue="fr" reinitialiser={erreur ? resultat : null} />

      {erreur && (
        <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
          {erreur}
        </p>
      )}

      <button type="submit" disabled={enCours || verification} className={classeBoutonPlein}>
        {enCours ? 'Envoi…' : verification ? 'Vérification…' : 'Recevoir mon lien'}
      </button>
    </form>
  )
}
