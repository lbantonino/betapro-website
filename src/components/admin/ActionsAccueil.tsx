'use client'

import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { Role } from '@/lib/admin/personnes'

type Echec = 'session_expiree' | 'erreur_technique'

export type ActionsAccueilProps = {
  deconnecter: () => Promise<void>
  couperTout: () => Promise<{ etat: Echec }>
  rouvrir: () => Promise<{ etat: 'ok' | 'interdit' | Echec }>
}

/* Une action qui ne lève jamais : un réseau coupé donne un message, pas
   l'écran d'erreur de Next. */
async function sans<R extends { etat: string }>(f: () => Promise<R>): Promise<R | { etat: 'erreur_technique' }> {
  try {
    return await f()
  } catch (e) {
    unstable_rethrow(e)
    console.error("L'action a échoué.", e)
    return { etat: 'erreur_technique' }
  }
}

function Message({ etat }: { etat: Echec | 'interdit' | null }) {
  if (!etat) return null
  if (etat === 'session_expiree') {
    return (
      <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
        Votre session a expiré.{' '}
        <Link href="/admin/connexion" className="underline underline-offset-2">
          Reconnectez-vous.
        </Link>
      </p>
    )
  }
  return (
    <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
      {etat === 'interdit' ? "Cette action n'est pas permise." : 'Un problème est survenu. Réessayez dans un instant.'}
    </p>
  )
}

/* Le bouton du développeur, quand l'accès du client est bloqué. */
export function BoutonRouvrir({ rouvrir, prenomClient }: { rouvrir: ActionsAccueilProps['rouvrir']; prenomClient: string }) {
  const router = useRouter()
  const [enCours, demarrer] = useTransition()
  const [etat, setEtat] = useState<Echec | 'interdit' | null>(null)

  function cliquer() {
    setEtat(null)
    demarrer(async () => {
      const r = await sans(rouvrir)
      if (r.etat === 'ok') router.refresh()
      else setEtat(r.etat)
    })
  }

  return (
    <>
      <Message etat={etat} />
      <button
        type="button"
        onClick={cliquer}
        disabled={enCours}
        className="min-h-12 cursor-pointer rounded-coin border border-texte bg-transparent text-base font-semibold text-white disabled:cursor-wait disabled:opacity-70"
      >
        {enCours ? 'Réouverture…' : `Rouvrir l'accès de ${prenomClient}`}
      </button>
    </>
  )
}

/* Le bas de l'accueil : se déconnecter (sur ordinateur, dans la colonne de
   navigation), ou couper l'accès partout. */
export function PiedAccueil({
  role,
  prenomClient,
  actions,
}: {
  role: Role
  prenomClient: string
  actions: ActionsAccueilProps
}) {
  const [enCours, demarrer] = useTransition()
  const [etat, setEtat] = useState<Echec | null>(null)

  function couper() {
    setEtat(null)
    demarrer(async () => {
      const r = await sans(actions.couperTout)
      setEtat(r.etat)
    })
  }

  return (
    <footer className="mt-auto flex flex-col gap-2.5 border-t border-bordure px-5 pt-6 pb-7 lg:mt-10 lg:gap-1 lg:border-0 lg:p-0">
      <Message etat={etat} />
      <form action={actions.deconnecter} className="flex flex-col lg:hidden">
        <button
          type="submit"
          className="flex min-h-[50px] cursor-pointer items-center justify-center rounded-coin border border-bordure-champ bg-transparent text-base font-medium text-white"
        >
          Se déconnecter
        </button>
      </form>
      <button
        type="button"
        onClick={couper}
        disabled={enCours}
        className="min-h-12 cursor-pointer border-0 bg-transparent text-base font-medium text-[#f2a0a0] underline underline-offset-[3px] disabled:cursor-wait disabled:opacity-70 lg:min-h-10 lg:self-start lg:p-0"
      >
        Déconnecter tous les appareils
      </button>
      <p className="m-0 text-center text-[13px] leading-[1.45] text-texte-2 lg:text-left lg:text-sm">
        {role === 'developpeur'
          ? `Coupe toutes les sessions et bloque les liens de ${prenomClient}. Vous gardez votre accès.`
          : 'Téléphone perdu ou volé ? Coupe l’accès partout. Antonino vous le rouvrira.'}
      </p>
    </footer>
  )
}
