'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { MetierId } from '@/content/metiers'

type Option = { id: MetierId | null; nom: string }
type Props = { libelle: string; options: Option[]; choisie: MetierId | null; surChoix: (id: MetierId | null) => void }

/* Le filtre des réalisations, dès la tablette : un rectangle avec le métier
   choisi (« Tout » au départ), qui déroule la liste des métiers. Il a la
   largeur du plus long nom : tous les noms sont posés les uns sur les autres
   dans le bouton, invisibles sauf celui qui est choisi. La liste se ferme au
   choix, par Échap, en cliquant ailleurs ou en la quittant au clavier. */
export function MenuFiltre({ libelle, options, choisie, surChoix }: Props) {
  const [ouvert, setOuvert] = useState(false)
  const element = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const id = useId()
  const courante = options.find((o) => o.id === choisie) ?? options[0]

  useEffect(() => {
    if (!ouvert) return
    const ailleurs = (e: PointerEvent) => {
      if (!element.current?.contains(e.target as Node | null)) setOuvert(false)
    }
    document.addEventListener('pointerdown', ailleurs)
    return () => document.removeEventListener('pointerdown', ailleurs)
  }, [ouvert])

  function fermerSurBouton() {
    setOuvert(false)
    bouton.current?.focus()
  }

  return (
    <div
      ref={element}
      className="relative w-fit"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOuvert(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && ouvert) fermerSurBouton()
      }}
    >
      <span id={`${id}-libelle`} className="mb-2.5 block text-[15px] text-texte-2">
        {libelle}
      </span>
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls={`${id}-liste`}
        aria-labelledby={`${id}-libelle ${id}-valeur`}
        onClick={() => setOuvert((o) => !o)}
        className={`flex min-h-14 cursor-pointer items-center gap-6 rounded-coin border bg-champ px-5 text-left text-[17px] font-semibold text-white transition-colors hover:border-white ${
          ouvert ? 'border-white' : 'border-bordure-champ'
        }`}
      >
        <span className="grid">
          <span id={`${id}-valeur`} className="col-start-1 row-start-1">
            {courante.nom}
          </span>
          {options.map((o) => (
            <span key={o.id ?? 'tout'} aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-nowrap">
              {o.nom}
            </span>
          ))}
        </span>
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`}
        >
          <path d="M3 5.25 7 9.25l4-4" />
        </svg>
      </button>
      <div
        id={`${id}-liste`}
        role="group"
        aria-label={libelle}
        hidden={!ouvert}
        className="absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-coin border border-bordure-champ bg-champ py-1.5 shadow-[0_18px_40px_rgba(0,0,0,.5)]"
      >
        {options.map((o) => (
          <button
            key={o.id ?? 'tout'}
            type="button"
            aria-pressed={o.id === choisie}
            onClick={() => {
              surChoix(o.id)
              fermerSurBouton()
            }}
            className={`flex min-h-11 w-full cursor-pointer items-center px-5 text-left text-[16px] font-semibold transition-colors focus-visible:-outline-offset-2 ${
              o.id === choisie ? 'bg-rouge text-white' : 'text-texte hover:bg-white/8 hover:text-white'
            }`}
          >
            {o.nom}
          </button>
        ))}
      </div>
    </div>
  )
}
