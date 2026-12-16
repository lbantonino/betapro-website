'use client'

import { useEffect, useState, type ReactNode } from 'react'

/* Au-delà de ce défilement, en pixels, la barre se replie dans le bouton ☰. */
export const SEUIL_REPLI = 24

/* La position d'un élément dans la page, sans ses transformations : le
   mouvement en cours ne fausse pas la mesure. */
function gauche(element: HTMLElement) {
  let x = 0
  for (let n: HTMLElement | null = element; n; n = n.offsetParent as HTMLElement | null) x += n.offsetLeft
  return x
}

/* Le cadre de la barre du haut, comme sur le site de Synode. Dès qu'on fait
   défiler, il se replie (data-replie) : les liens et FR / NL
   (data-vers-menu) partent l'un après l'autre vers la droite, en
   rétrécissant, et se fondent dans le bouton ☰ (data-bouton-menu). Tout en
   haut, ils en ressortent. Le mouvement est dans globals.css ; le cadre
   mesure le chemin de chaque élément jusqu'au bouton (--vers-menu) et son
   rang, à l'aller (--rang, de gauche à droite) et au retour (--rang-retour). */
export function CadreEntete({ className, children }: { className: string; children: ReactNode }) {
  const [cadre, setCadre] = useState<HTMLDivElement | null>(null)
  const [replie, setReplie] = useState(false)

  // Une mesure du défilement par image au plus.
  useEffect(() => {
    let image = 0
    const mesurer = () => {
      image = 0
      setReplie(window.scrollY > SEUIL_REPLI)
    }
    const demander = () => {
      if (!image) image = requestAnimationFrame(mesurer)
    }
    mesurer()
    window.addEventListener('scroll', demander, { passive: true })
    return () => {
      window.removeEventListener('scroll', demander)
      cancelAnimationFrame(image)
    }
  }, [])

  // Le chemin jusqu'au bouton : à l'arrivée, une fois les polices chargées et à chaque changement de taille.
  useEffect(() => {
    if (!cadre) return
    const mesurer = () => {
      const bouton = cadre.querySelector<HTMLElement>('[data-bouton-menu]')
      if (!bouton) return
      const cible = gauche(bouton) + bouton.offsetWidth / 2
      const elements = Array.from(cadre.querySelectorAll<HTMLElement>('[data-vers-menu]')).filter((e) => e.offsetWidth)
      elements.forEach((element, rang) => {
        element.style.setProperty('--vers-menu', `${Math.round(cible - gauche(element) - element.offsetWidth / 2)}px`)
        element.style.setProperty('--rang', String(rang))
        element.style.setProperty('--rang-retour', String(elements.length - 1 - rang))
      })
    }
    mesurer()
    let actif = true
    document.fonts?.ready.then(() => {
      if (actif) mesurer()
    })
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mesurer)
    observateur?.observe(cadre)
    return () => {
      actif = false
      observateur?.disconnect()
    }
  }, [cadre])

  return (
    <div ref={setCadre} data-entete="" data-replie={replie ? '' : undefined} className={className}>
      {children}
    </div>
  )
}
