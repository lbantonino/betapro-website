import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import { chemin } from '@/lib/routes'
import { FOND_BANDEAU } from './fondBandeau'
import { liensMenu, pageDuMenu, type ContextePage } from './liens'
import { MenuMobile } from './MenuMobile'
import { SelecteurLangue } from './SelecteurLangue'
import { SousMenuServices } from './SousMenuServices'
import { VerreFond } from './VerreLiquide'
import { VignetteMetier } from './VignetteMetier'

type Props = ContextePage & { galerieVisible: boolean }

const LOGO_BLANC = 'brightness-0 invert drop-shadow-[0_1px_6px_rgb(0_0_0/0.35)]'

/* L'en-tête : un bandeau de verre presque invisible qui flotte en haut de
   l'écran, sur toutes les pages, et reste en place au défilement. Le logo
   est en blanc. Le fond est posé sur un calque à part. « Services » (sur ordinateur) et le bouton du menu (sur
   téléphone) agrandissent le bandeau vers le bas : son calque s'efface et
   le panneau ouvert, du même fond, prend le relais. */
export function EnTete({ langue, page, metier, galerieVisible }: Props) {
  const liens = liensMenu(langue, galerieVisible)
  const courante = pageDuMenu(page)
  const t = TEXTES[langue]
  const vignette = (m: (typeof METIERS)[number], sizes: string, className: string) => (
    <VignetteMetier metier={m} langue={langue} sizes={sizes} className={className} />
  )
  const vignettes = (
    <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0 tracking-normal lg:grid-cols-8">
      {METIERS.map((m) => (
        <li key={m.id}>{vignette(m, '(min-width: 1024px) 160px, 25vw', 'aspect-square rounded-[10px]')}</li>
      ))}
    </ul>
  )
  const vignettesMobile = (
    <ul className="m-0 flex list-none snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 py-0 [scrollbar-width:none]">
      {METIERS.map((m) => (
        <li key={m.id} className="w-[132px] shrink-0 snap-start">
          {vignette(m, '132px', 'aspect-square rounded-[10px]')}
        </li>
      ))}
    </ul>
  )
  return (
    <header className="marges fixed inset-x-0 top-0 z-40 pt-3 md:pt-4">
      {/* --bandeau : la hauteur du bandeau, reprise par les panneaux qui
          s'ouvrent pour placer leur contenu juste en dessous. */}
      <div data-entete className="group/entete conteneur relative [--bandeau:72px] md:[--bandeau:96px]">
        <VerreFond
          className={`absolute inset-0 rounded-[16px] ${FOND_BANDEAU} group-has-[[data-ouvert]]/entete:invisible md:rounded-[20px]`}
        />
        <div className="relative flex h-(--bandeau) items-center justify-between gap-6 pr-3 pl-4 [text-shadow:0_1px_10px_rgb(0_0_0/0.45)] md:px-9">
          <Link href={chemin('accueil', langue)} aria-label={t.menu.accueil} className="flex items-center gap-3 no-underline">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/monogramme.webp" alt="" width={30} height={46} className={`h-9 w-auto md:h-11 ${LOGO_BLANC}`} />
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/nom.webp" alt="" width={115} height={17} className={`h-[14px] w-auto md:h-[16px] ${LOGO_BLANC}`} />
          </Link>
          <nav aria-label={t.menu.navigation} className="hidden md:block">
            <ul className="m-0 flex list-none items-center gap-8 p-0 text-[15px] font-semibold tracking-[0.03em] lg:gap-11">
              {liens.map((l) =>
                l.page === 'services' ? (
                  <SousMenuServices
                    key={l.page}
                    langue={langue}
                    libelle={l.libelle}
                    href={l.href}
                    courante={l.page === courante}
                    vignettes={vignettes}
                  />
                ) : (
                  <li key={l.page}>
                    <Link
                      href={l.href}
                      aria-current={l.page === courante ? 'page' : undefined}
                      className={`relative py-1 no-underline transition-colors hover:text-white ${
                        l.page === courante
                          ? 'text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-rouge'
                          : 'text-white/70'
                      }`}
                    >
                      {l.libelle}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </nav>
          <div className="flex items-center gap-4">
            <SelecteurLangue langue={langue} page={page} metier={metier} />
            <MenuMobile langue={langue} liens={liens} courante={courante} vignettes={vignettesMobile} />
          </div>
        </div>
      </div>
    </header>
  )
}
