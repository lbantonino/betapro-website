'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/* Le cadre de l'en-tête, qui dit de quel fond la barre a besoin
   (data-fond) : « noir » tant que la photo du haut de page passe derrière
   elle, « rouge » dès que la page n'a plus que du noir sous la barre. Les
   couleurs elles-mêmes sont dans EnTete, avec la variante « barre-rouge »
   (globals.css), qui ne vaut que sur ordinateur : sur téléphone et tablette,
   la barre reste noire. Une page sans photo est rouge dès le départ, rendue
   ainsi par le serveur. */
export function CadreEntete({ sansPhoto, children }: { sansPhoto: boolean; children: ReactNode }) {
  const [rouge, setRouge] = useState(sansPhoto)
  const entete = useRef<HTMLElement>(null)

  /* La photo commence tout en haut de la page : elle est derrière la barre
     tant que son bas dépasse le bas de la barre. */
  useEffect(() => {
    const photo = document.querySelector('[data-haut-photo]')
    if (!photo || !entete.current || !('IntersectionObserver' in window)) return
    const observateur = new IntersectionObserver((entrees) => setRouge(!entrees[entrees.length - 1].isIntersecting), {
      rootMargin: `-${entete.current.offsetHeight}px 0px 0px 0px`,
    })
    observateur.observe(photo)
    return () => observateur.disconnect()
  }, [])

  return (
    <header
      ref={entete}
      data-entete
      data-fond={rouge ? 'rouge' : 'noir'}
      className="pointer-events-none fixed inset-x-0 top-0 z-40"
    >
      {children}
    </header>
  )
}
