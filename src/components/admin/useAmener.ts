'use client'

import { useEffect, useEffectEvent, useState } from 'react'

/* Amène à l'écran ce qui vient d'apparaître loin des yeux : un refus affiché
   plus haut dans une longue page, la suite d'un choix fait en bas d'une grille.
   La fonction rendue s'appelle en même temps que le changement ; `trouver` ne
   cherche la cible qu'une fois l'écran à jour. */
export function useAmener(trouver: () => { cible: Element | null | undefined; block: ScrollLogicalPosition }): () => void {
  const [demande, setDemande] = useState(0)
  const amener = useEffectEvent(() => {
    const { cible, block } = trouver()
    const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    cible?.scrollIntoView?.({ behavior: calme ? 'auto' : 'smooth', block })
  })
  useEffect(() => {
    if (demande > 0) amener()
  }, [demande])
  return () => setDemande((n) => n + 1)
}
