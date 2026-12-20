'use client'

import { startTransition, useActionState, useEffect, useMemo, useState } from 'react'
import { actionAdminSure } from './actionAdmin'
import { classeBoutonPlein, Panneau, Titre } from './CadreAdmin'
import { LienExpire } from './BoutonLien'
import type { ResultatCoupure } from '@/app/(admin)/admin/actions-acces'

type Props = {
  action: (precedent: ResultatCoupure | null, fd: FormData) => Promise<ResultatCoupure>
  /** Le prénom du client, dit dans la confirmation. */
  prenomClient: string
}

/* La page du lien « Déconnecter tous les appareils » de l'e-mail d'alerte.
   Même principe que la page de connexion : le jeton reste après le « # »,
   ouvrir la page ne coupe rien, seul le bouton agit. */
export function BoutonCouper({ action, prenomClient }: Props) {
  const [resultat, envoyer, enCours] = useActionState(useMemo(() => actionAdminSure(action), [action]), null)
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

  if (resultat?.etat === 'coupe') {
    return (
      <Panneau icone="courrier" titre="C'est fait" role="status">
        <p className="m-0 text-base leading-normal text-white">
          Tous les appareils sont déconnectés. L&apos;accès de {prenomClient} est bloqué jusqu&apos;à ce que vous le
          rouvriez.
        </p>
      </Panneau>
    )
  }
  if (jeton === '' || resultat?.etat === 'expire') return <LienExpire />

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-5">
      <input type="hidden" name="jeton" value={jeton ?? ''} />
      <div className="flex flex-col gap-2">
        <Titre>Couper l&apos;accès</Titre>
        <p className="m-0 text-base leading-normal">
          Les sessions ouvertes sont fermées et les liens de {prenomClient} ne marchent plus.
        </p>
      </div>
      {resultat?.etat === 'erreur_technique' && (
        <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
          Un problème est survenu. Réessayez dans un instant.
        </p>
      )}
      <button type="submit" disabled={enCours || jeton === undefined} className={classeBoutonPlein}>
        {enCours ? 'Déconnexion…' : 'Déconnecter tous les appareils'}
      </button>
    </form>
  )
}
