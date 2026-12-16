'use client'

import { useEffect, useId, useState, type CSSProperties } from 'react'
import { carteDeplacement, verreLiquidePossible, type NavigateurAvecMarques } from '@/lib/verreLiquide'

/* La largeur de la bande qui tord la photo, au plus, et la force de la
   déformation, en pixels : volontairement discrètes. */
const BORD = 32
const FORCE = 22

type Carte = { url: string; largeur: number; hauteur: number }

/* Pose le verre liquide sur un élément de classe « verre » : dans Chrome,
   Edge et Android, une carte de déplacement à sa taille, redessinée quand
   il change de taille, tord la photo près de ses bords. Ailleurs, rien ne
   change et le verre reste simplement dépoli. Rendre « filtre » à côté de
   l'élément, jamais dans un parent caché, et lui donner « cible » comme
   ref et « style ». */
export function useVerreLiquide<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null)
  const [carte, setCarte] = useState<Carte | null>(null)
  const id = `verre-${useId().replace(/[^\w-]/g, '')}`

  useEffect(() => {
    if (!el || !verreLiquidePossible(navigator as NavigateurAvecMarques)) return
    let image = 0
    let taille = ''
    const dessiner = () => {
      const largeur = el.offsetWidth
      const hauteur = el.offsetHeight
      // Un panneau fermé n'a pas de taille ; la carte d'avant reste bonne s'il rouvre pareil.
      if (!largeur || !hauteur || taille === `${largeur}x${hauteur}`) return
      const toile = document.createElement('canvas')
      toile.width = largeur
      toile.height = hauteur
      const contexte = toile.getContext('2d')
      if (!contexte) return
      const rayon = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
      const pixels = carteDeplacement(largeur, hauteur, rayon, Math.min(BORD, hauteur * 0.4))
      contexte.putImageData(new ImageData(pixels, largeur, hauteur), 0, 0)
      taille = `${largeur}x${hauteur}`
      setCarte({ url: toile.toDataURL(), largeur, hauteur })
    }
    const observateur = new ResizeObserver(() => {
      cancelAnimationFrame(image)
      image = requestAnimationFrame(dessiner)
    })
    observateur.observe(el)
    return () => {
      observateur.disconnect()
      cancelAnimationFrame(image)
    }
  }, [el])

  const filtre = carte && (
    <svg aria-hidden="true" width="0" height="0" className="pointer-events-none absolute">
      <filter
        id={id}
        x="0"
        y="0"
        width={carte.largeur}
        height={carte.hauteur}
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={carte.url}
          x="0"
          y="0"
          width={carte.largeur}
          height={carte.hauteur}
          preserveAspectRatio="none"
          result="carte"
        />
        <feDisplacementMap in="SourceGraphic" in2="carte" scale={FORCE} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
  const style = carte ? ({ '--verre-liquide': `url(#${id})` } as CSSProperties) : undefined
  return { cible: setEl, filtre, style }
}

/* Le fond du bandeau du haut, en verre liquide. */
export function VerreFond({ className }: { className: string }) {
  const { cible: verre, filtre: filtreVerre, style: styleVerre } = useVerreLiquide<HTMLDivElement>()
  return (
    <>
      <div ref={verre} aria-hidden="true" className={className} style={styleVerre} />
      {filtreVerre}
    </>
  )
}
