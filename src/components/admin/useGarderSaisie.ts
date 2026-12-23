'use client'

import { useEffect } from 'react'

/* Sur ordinateur, la colonne de gauche est toujours à portée : un clic, et les
   photos choisies et leurs textes étaient perdus. Tant que `aGarder` est vrai,
   un lien de la page demande d'abord confirmation, et le navigateur prévient
   avant de fermer ou de recharger. Écouté sur la fenêtre, avant Next : aucun
   lien de l'admin n'a besoin de le savoir. */
export function useGarderSaisie(aGarder: boolean, question: string) {
  useEffect(() => {
    if (!aGarder) return
    function cliquer(e: MouseEvent) {
      const lien = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null
      /* Un autre onglet, ou un saut dans la page : rien n'est perdu. */
      if (!lien || lien.target === '_blank' || lien.getAttribute('href')!.startsWith('#')) return
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (window.confirm(question)) return
      e.preventDefault()
      e.stopPropagation()
    }
    const quitter = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('click', cliquer, true)
    window.addEventListener('beforeunload', quitter)
    return () => {
      window.removeEventListener('click', cliquer, true)
      window.removeEventListener('beforeunload', quitter)
    }
  }, [aGarder, question])
}
