'use client'

import { useEffect, useState, type ReactNode } from 'react'

const arrondi = (x: number) => Math.round(x * 100) / 100

/* La rangée des métiers du menu ☰ sur téléphone, à faire défiler du doigt.
   Au-dessus, son titre et « Glissez → » ; en dessous, une barre rouge qui
   montre la part visible de la rangée et avance avec elle. children : la
   liste qui défile. Dès la tablette, la liste devient une grille : le
   titre, l'indice et la barre disparaissent. */
export function RangeeGlissable({ titre, indice, children }: { titre: string; indice: string; children: ReactNode }) {
  const [zone, setZone] = useState<HTMLDivElement | null>(null)
  // En pour cent de la piste : la longueur de la barre et son départ.
  const [barre, setBarre] = useState({ largeur: 100, debut: 0 })

  useEffect(() => {
    const liste = zone?.firstElementChild
    if (!(liste instanceof HTMLElement)) return
    const mesurer = () => {
      const { clientWidth, scrollWidth, scrollLeft } = liste
      // Menu fermé : la rangée n'a pas de largeur.
      if (!clientWidth || !scrollWidth) return
      setBarre({
        largeur: arrondi((clientWidth / scrollWidth) * 100),
        debut: arrondi((scrollLeft / clientWidth) * 100),
      })
    }
    liste.addEventListener('scroll', mesurer, { passive: true })
    // Mesure aussi à l'ouverture du menu et quand l'écran tourne.
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mesurer)
    observateur?.observe(liste)
    return () => {
      liste.removeEventListener('scroll', mesurer)
      observateur?.disconnect()
    }
  }, [zone])

  return (
    <>
      <div className="mb-3 flex items-baseline justify-between gap-4 px-[clamp(16px,4vw,56px)] md:hidden">
        <p className="titre m-0 text-[18px] tracking-[0.02em]">{titre}</p>
        <p aria-hidden="true" className="m-0 inline-flex items-center gap-2 text-[15px] text-texte">
          {indice}
          <svg
            width="22"
            height="12"
            viewBox="0 0 22 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="text-rouge"
          >
            <path d="M0 6h20M15 1l5 5-5 5" />
          </svg>
        </p>
      </div>
      <div ref={setZone}>{children}</div>
      <div
        aria-hidden="true"
        className="mx-[clamp(16px,4vw,56px)] mt-3.5 h-[3px] overflow-hidden rounded-full bg-bordure md:hidden"
      >
        <span
          data-testid="progression"
          className="block h-full rounded-full bg-rouge"
          style={{ width: `${barre.largeur}%`, transform: `translateX(${barre.debut}%)` }}
        />
      </div>
    </>
  )
}
