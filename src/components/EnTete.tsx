import Link from 'next/link'
import { TEXTES } from '@/content/textes'
import { chemin } from '@/lib/routes'
import { liensMenu, pageDuMenu, type ContextePage } from './liens'
import { MenuMobile } from './MenuMobile'
import { SelecteurLangue } from './SelecteurLangue'

type Props = ContextePage & { surPhoto: boolean; galerieVisible: boolean }

/* L'en-tête : logo, menu, FR / NL. Posé sur la photo du haut de page quand
   il y en a une, sinon sur fond noir avec un filet. */
export function EnTete({ langue, page, metier, surPhoto, galerieVisible }: Props) {
  const liens = liensMenu(langue, galerieVisible)
  const courante = pageDuMenu(page)
  const t = TEXTES[langue]
  return (
    <header
      className={`marges z-30 py-5 md:py-7 ${surPhoto ? 'absolute inset-x-0 top-0' : 'relative border-b border-bordure bg-noir'}`}
    >
      <div className="conteneur flex items-center justify-between gap-6">
        <Link
          href={chemin('accueil', langue)}
          aria-label={t.menu.accueil}
          className="relative z-50 flex items-center gap-3.5 no-underline"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
          <img src="/logo/monogramme.webp" alt="" width={30} height={46} className="h-9 w-auto md:h-[46px]" />
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
          <img src="/logo/nom.webp" alt="" width={115} height={17} className="h-[14px] w-auto md:h-[17px]" />
        </Link>
        <nav aria-label={t.menu.navigation} className="hidden md:block">
          <ul className="m-0 flex list-none gap-9 p-0 text-[15px] font-medium tracking-[0.04em]">
            {liens.map((l) => (
              <li key={l.page}>
                <Link
                  href={l.href}
                  aria-current={l.page === courante ? 'page' : undefined}
                  className={`no-underline hover:text-white ${l.page === courante ? 'text-white' : 'text-texte'}`}
                >
                  {l.libelle}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="relative z-50 flex items-center gap-4">
          <SelecteurLangue langue={langue} page={page} metier={metier} />
          <MenuMobile langue={langue} liens={liens} courante={courante} />
        </div>
      </div>
    </header>
  )
}
