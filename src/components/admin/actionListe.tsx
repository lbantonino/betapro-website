'use client'

import Link from 'next/link'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'
import type { ResultatAdmin } from '@/lib/admin/realisations'

/* La marche commune des listes de l'admin (flèches, « Restaurer ») : un seul
   appel à la fois, la page relue après un succès, l'échec dit en clair. */

export type ReponseListe = ResultatAdmin | { etat: 'session_expiree' } | { etat: 'erreur_technique' }
export type Probleme = 'session' | 'introuvable' | 'technique'

const RETENTER = 'Un problème est survenu. Réessayez dans un instant.'

export function useActionListe() {
  const router = useRouter()
  const [enCours, setEnCours] = useState(false)
  const [probleme, setProbleme] = useState<Probleme | null>(null)
  /* Le verrou est lu tout de suite : un double toucher n'envoie pas deux appels. */
  const verrou = useRef(false)

  async function lancer(e: FormEvent, appel: () => Promise<ReponseListe>) {
    e.preventDefault()
    if (verrou.current) return
    verrou.current = true
    setEnCours(true)
    setProbleme(null)
    try {
      const r = await appel()
      if (r.etat === 'ok') router.refresh()
      else if (r.etat === 'session_expiree') setProbleme('session')
      else setProbleme(r.etat === 'refuse' && r.raison === 'introuvable' ? 'introuvable' : 'technique')
    } catch (err) {
      unstable_rethrow(err)
      console.error("L'action sur la liste a échoué.", err)
      setProbleme('technique')
    } finally {
      verrou.current = false
      setEnCours(false)
    }
  }

  return { enCours, probleme, lancer }
}

export function AlerteListe({ probleme }: { probleme: Probleme | null }) {
  if (!probleme) return null
  return (
    <p role="alert" className="m-0 border-l-[3px] border-rouge pl-4 text-[15px] text-white">
      {probleme === 'session' ? (
        <>
          Votre session a expiré.{' '}
          <Link href="/admin/connexion" className="underline underline-offset-2">
            Reconnectez-vous.
          </Link>
        </>
      ) : probleme === 'introuvable' ? (
        "Cette photo n'existe plus."
      ) : (
        RETENTER
      )}
    </p>
  )
}
