'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { FOND_PANNEAU } from './fondBandeau'
import { IconeRappel } from './Icones'
import { lienRappel, type LienMenu } from './liens'
import { useVerreLiquide } from './VerreLiquide'

type Props = { langue: Langue; liens: LienMenu[]; courante: string; vignettes: ReactNode; langues: ReactNode }

/* Le menu du bouton ☰ : toujours là sur téléphone, et sur ordinateur une
   fois la barre repliée au défilement (CadreEntete). Il ouvre un panneau
   de verre sous la barre, sur toute sa largeur sur téléphone, à droite sur
   ordinateur : les pages en grand, les métiers en carrés photo qu'on fait
   défiler du doigt sous « Services », FR / NL et le rappel. La page
   derrière s'assombrit ; un toucher dessus, Échap, le bouton ou un lien
   referment le menu. Les carrés et FR / NL arrivent tout faits du
   serveur. */
export function MenuMobile({ langue, liens, courante, vignettes, langues }: Props) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const id = useId()
  const { cible: verre, filtre: filtreVerre, style: styleVerre } = useVerreLiquide<HTMLDivElement>()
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
        className="-mr-1.5 inline-flex size-11 cursor-pointer items-center justify-center text-white md:absolute md:top-1/2 md:right-[25px] md:-mt-[22px] md:mr-0"
      >
        <span aria-hidden="true" className="traits-menu">
          <span className="trait-menu" />
          <span className="trait-menu" />
          <span className="trait-menu" />
        </span>
      </button>
      {ouvert && (
        <div
          aria-hidden="true"
          onClick={() => setOuvert(false)}
          className="pointer-events-auto fixed inset-0 -z-20 bg-black/55"
        />
      )}
      {filtreVerre}
      <div
        ref={verre}
        id={id}
        hidden={!ouvert}
        style={styleVerre}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) setOuvert(false)
        }}
        className={`deplie-bandeau absolute inset-x-0 top-0 -z-10 max-h-[calc(100svh-24px)] overflow-y-auto overscroll-contain rounded-[16px] pt-(--bandeau) pb-4 md:left-auto md:w-[440px] md:rounded-[20px] ${FOND_PANNEAU}`}
      >
        <nav aria-label={t.menu.navigation}>
          <ul className="m-0 list-none p-0">
            {liens.map((l) => (
              <li key={l.page}>
                <Link
                  href={l.href}
                  aria-current={l.page === courante ? 'page' : undefined}
                  className="titre mx-4 flex min-h-[52px] items-center justify-between gap-4 text-[30px] leading-none text-white no-underline"
                >
                  {l.libelle}
                  {l.page === courante && <span aria-hidden="true" className="h-[3px] w-7 shrink-0 bg-rouge" />}
                </Link>
                {l.page === 'services' && <div className="pt-1 pb-3">{vignettes}</div>}
              </li>
            ))}
          </ul>
        </nav>
        <div className="mx-4 mt-2 border-t border-white/10 pt-1">{langues}</div>
        <Link
          href={lienRappel(langue)}
          className="mx-4 mt-4 flex min-h-[54px] items-center justify-center gap-2.5 rounded-[12px] bg-rouge text-base font-semibold text-white no-underline transition-colors hover:bg-rouge-survol"
        >
          <IconeRappel />
          {t.boutons.etreRappele}
        </Link>
      </div>
    </>
  )
}
