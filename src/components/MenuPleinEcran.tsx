'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { IconeRappel } from './Icones'
import { lienRappel, type LienMenu } from './liens'

type Props = { langue: Langue; liens: LienMenu[]; courante: string; vignettes: ReactNode; langues: ReactNode }

/* Le rang d'apparition d'un bloc du menu, pour l'entrée en cascade. */
const rang = (i: number) => ({ '--i': i }) as CSSProperties

/* Le menu du bouton ☰, sur téléphone seulement : sur tablette et
   ordinateur, la barre montre toujours tous ses liens. Il couvre tout
   l'écran, en noir : les pages en très grands titres, tous les métiers en
   carrés photo (à faire défiler du doigt sur téléphone, en grille à droite
   sur ordinateur), FR / NL et le rappel. Échap, le bouton ou un lien le
   referment. Les carrés et FR / NL arrivent tout faits du serveur. */
export function MenuPleinEcran({ langue, liens, courante, vignettes, langues }: Props) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const id = useId()
  const t = TEXTES[langue]

  useEffect(() => {
    if (!ouvert) return
    const fermerSurEchap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOuvert(false)
        bouton.current?.focus()
      }
    }
    document.addEventListener('keydown', fermerSurEchap)
    const debordement = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', fermerSurEchap)
      document.body.style.overflow = debordement
    }
  }, [ouvert])

  return (
    <>
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        aria-label={ouvert ? t.menu.fermer : t.menu.ouvrir}
        onClick={() => setOuvert((o) => !o)}
        data-bouton-menu
        /* Menu ouvert, la croix reste, même si le téléphone tourné devient
           aussi large qu'une tablette : sinon, plus moyen de le fermer. */
        className={`-mr-[11px] inline-flex size-11 cursor-pointer items-center justify-center text-white ${ouvert ? '' : 'md:hidden'}`}
      >
        <span aria-hidden="true" className="traits-menu">
          <span className="trait-menu" />
          <span className="trait-menu" />
          <span className="trait-menu" />
        </span>
      </button>
      <div
        id={id}
        hidden={!ouvert}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) setOuvert(false)
        }}
        className="menu-plein pointer-events-auto fixed inset-0 -z-10 overflow-y-auto overscroll-contain bg-noir"
      >
        <div className="marges pt-[calc(var(--sous-barre)+28px)] pb-12 md:pt-[calc(var(--sous-barre)+40px)]">
          <div className="conteneur grid grid-cols-1 gap-8 md:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-x-16">
            <nav aria-label={t.menu.navigation}>
              <ul className="m-0 list-none p-0">
                {liens.map((l, i) => (
                  <li key={l.page} className="entree-menu" style={rang(i)}>
                    <Link
                      href={l.href}
                      aria-current={l.page === courante ? 'page' : undefined}
                      className="titre inline-flex items-center gap-5 py-1.5 text-[46px] leading-none text-white no-underline transition-colors hover:text-rouge-survol md:text-[72px] lg:text-[84px]"
                    >
                      {l.libelle}
                      {l.page === courante && <span aria-hidden="true" className="h-1 w-8 shrink-0 bg-rouge md:w-12" />}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div
              className="entree-menu -mx-[clamp(16px,4vw,56px)] md:mx-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
              style={rang(2)}
            >
              {vignettes}
            </div>
            <div className="entree-menu flex flex-wrap items-center gap-x-8 gap-y-5" style={rang(4)}>
              <div className="text-lg [&_nav]:text-lg">{langues}</div>
              <Link
                href={lienRappel(langue)}
                className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-rouge px-7 text-base font-semibold text-white no-underline transition-colors hover:bg-rouge-survol sm:w-auto"
              >
                <IconeRappel />
                {t.boutons.etreRappele}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
