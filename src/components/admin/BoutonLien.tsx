'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useMemo, useState } from 'react'
import { actionAdminSure } from './actionAdmin'
import { classeBoutonPlein, Panneau, Titre } from './CadreAdmin'

export type ResultatLien = { etat: 'expire' | 'erreur_technique' }

type Props = {
  action: (precedent: ResultatLien | null, fd: FormData) => Promise<ResultatLien>
}

const LIEN_NOUVEAU = '/admin/connexion'

/* La page ouverte depuis le lien de l'e-mail. Le jeton est après le « # » :
   le navigateur ne l'envoie jamais au serveur, et on le retire de l'adresse
   dès qu'on l'a lu (historique, captures d'écran). Ouvrir la page ne
   consomme rien : seul le bouton, un envoi POST, ouvre la session. */
export function BoutonLien({ action }: Props) {
  const [resultat, envoyer, enCours] = useActionState(useMemo(() => actionAdminSure(action), [action]), null)
  /* undefined : pas encore lu (rendu serveur) ; '' : pas de jeton. */
  const [jeton, setJeton] = useState<string | undefined>(undefined)

  useEffect(() => {
    const lu = decodeURIComponent(window.location.hash.slice(1))
    if (lu) window.history.replaceState(null, '', window.location.pathname + window.location.search)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- le hash n'existe que dans le navigateur
    setJeton(lu)
  }, [])

  function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(() => envoyer(fd))
  }

  if (jeton === '' || resultat?.etat === 'expire') return <LienExpire />

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-5">
      <input type="hidden" name="jeton" value={jeton ?? ''} />
      <div className="flex flex-col gap-2">
        <Titre>Bonjour</Titre>
        <p className="m-0 text-base leading-normal">Touchez le bouton pour entrer dans l&apos;admin de BetaPro.</p>
      </div>
      {resultat?.etat === 'erreur_technique' && (
        <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
          Un problème est survenu. Réessayez dans un instant.
        </p>
      )}
      <button type="submit" disabled={enCours || jeton === undefined} className={classeBoutonPlein}>
        {enCours ? 'Connexion…' : 'Me connecter'}
      </button>
      <p className="m-0 text-[15px] leading-normal text-texte-2">Vous resterez connecté 30 jours sur ce téléphone.</p>
    </form>
  )
}

export function LienExpire() {
  return (
    <>
      <Panneau icone="horloge" titre="Lien expiré" role="status">
        <p className="m-0 text-base leading-normal text-white">Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.</p>
      </Panneau>
      <Link href={LIEN_NOUVEAU} className={classeBoutonPlein}>
        Demander un nouveau lien
      </Link>
    </>
  )
}
