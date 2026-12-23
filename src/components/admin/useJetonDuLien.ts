'use client'

import { useEffect, useState } from 'react'

/* Le jeton d'un lien reçu par e-mail, lu après le « # » de l'adresse puis
   retiré de la barre d'adresse (historique, captures d'écran).
   undefined : pas encore lu (rendu serveur) ; '' : l'adresse n'en avait pas.
   En développement, React lance cet effet deux fois : la seconde fois, le
   jeton a déjà été retiré de l'adresse, on garde donc celui déjà lu.
   Un jeton est en base64url : il n'y a rien à décoder. */
export function useJetonDuLien(): string | undefined {
  const [jeton, setJeton] = useState<string | undefined>(undefined)

  useEffect(() => {
    const lu = window.location.hash.slice(1)
    if (lu) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- le hash n'existe que dans le navigateur
      setJeton(lu)
    } else {
      setJeton((deja) => deja ?? '')
    }
  }, [])

  return jeton
}
