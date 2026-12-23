import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'
import { CarreAutreProjet } from './CarreAutreProjet'
import { liensMenu, pageDuMenu, type ContextePage } from './liens'
import { MenuPleinEcran } from './MenuPleinEcran'
import { RangeeGlissable } from './RangeeGlissable'
import { SelecteurLangue } from './SelecteurLangue'
import { SousMenuServices } from './SousMenuServices'
import { VignetteMetier } from './VignetteMetier'

type Props = ContextePage & { galerieVisible: boolean; images: ImagesSite }

/* L'en-tête : une barre toute noire, sans contour, toujours en haut de
   l'écran, sur toutes les pages. Sur téléphone, elle est collée en haut,
   d'un bord à l'autre ; dès la tablette, elle flotte, coins arrondis,
   détachée des bords, et la photo du haut passe dessous. Sur ordinateur et tablette : le logo,
   Accueil, Services, Réalisations, Contact et FR / NL ; la page en cours a
   son mot en rouge. Sur téléphone : le logo et le bouton ☰. « Services »
   déroule un panneau noir sur toute la largeur de l'écran ; le bouton ☰
   ouvre un menu noir plein écran (MenuPleinEcran). Les panneaux s'ouvrent
   derrière la barre (--barre, --sous-barre : dans globals.css). Hors de la
   barre et des panneaux, l'en-tête laisse passer les clics vers la page. */
export function EnTete({ langue, page, metier, galerieVisible, images }: Props) {
  const liens = liensMenu(langue, galerieVisible)
  const courante = pageDuMenu(page)
  const t = TEXTES[langue]
  const vignette = (m: (typeof METIERS)[number], sizes: string, className: string) => (
    <VignetteMetier metier={m} langue={langue} images={images} sizes={sizes} className={className} />
  )
  const vignettes = (
    <ul className="m-0 grid list-none grid-cols-5 gap-2 p-0 tracking-normal lg:grid-cols-9">
      {METIERS.map((m) => (
        <li key={m.id}>{vignette(m, '(min-width: 1024px) 140px, 20vw', 'aspect-square rounded-[10px]')}</li>
      ))}
      <li>
        <CarreAutreProjet langue={langue} className="aspect-square rounded-[10px]" />
      </li>
    </ul>
  )
  /* Dans le menu plein écran : sur téléphone, une rangée à faire défiler du
     doigt, d'un bord à l'autre de l'écran, avec « Nos 8 métiers »,
     « Glissez → » et une barre qui avance (RangeeGlissable) ; on en voit
     deux et demie, la troisième coupée annonce la suite. Une grille de 3
     sur 3 dès la tablette. Après les 8 métiers, le carré rouge « Un autre
     projet ? » (CarreAutreProjet). */
  const vignettesMenu = (
    <RangeeGlissable titre={t.menu.metiers} indice={t.menu.glisser}>
      <ul className="m-0 flex list-none snap-x snap-mandatory scroll-px-[clamp(16px,4vw,56px)] gap-2 overflow-x-auto px-[clamp(16px,4vw,56px)] py-0 [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-3 md:overflow-visible md:px-0">
        {METIERS.map((m) => (
          <li key={m.id} className="w-[min(calc((100vw-32px)/2.5),200px)] shrink-0 snap-start md:w-auto">
            {vignette(m, '(min-width: 1024px) 190px, (min-width: 768px) 30vw, 200px', 'aspect-square rounded-[10px]')}
          </li>
        ))}
        <li className="w-[min(calc((100vw-32px)/2.5),200px)] shrink-0 snap-start md:w-auto">
          <CarreAutreProjet langue={langue} className="aspect-square rounded-[10px]" />
        </li>
      </ul>
    </RangeeGlissable>
  )
  return (
    <header data-entete className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-(--ecart-barre) md:px-[clamp(16px,4vw,56px)]">
      <div
        data-barre
        className="conteneur pointer-events-auto flex h-(--barre) items-center justify-between gap-6 bg-noir px-4 md:rounded-[10px] md:px-6 md:shadow-[0_10px_30px_rgb(0_0_0/0.35)] lg:px-9"
      >
        <Link
          href={chemin('accueil', langue)}
          aria-label={t.menu.accueil}
          className="flex items-center gap-2.5 no-underline md:gap-3"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
          <img src="/logo/monogramme.webp" alt="" width={30} height={46} className="h-8 w-auto md:h-9" />
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
          <img src="/logo/nom.webp" alt="" width={115} height={17} className="h-[12px] w-auto md:h-[14px]" />
        </Link>
        <nav aria-label={t.menu.navigation} className="hidden md:block">
          <ul className="m-0 flex list-none items-center gap-6 p-0 text-[15px] font-semibold tracking-[0.03em] lg:gap-10">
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
                    className={`inline-flex min-h-10 items-center no-underline transition-colors ${
                      l.page === courante ? 'text-rouge' : 'text-white/70 hover:text-white'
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
          <div className="hidden md:-mr-2 md:block">
            <SelecteurLangue langue={langue} page={page} metier={metier} />
          </div>
          <MenuPleinEcran
            langue={langue}
            liens={liens}
            courante={courante}
            vignettes={vignettesMenu}
            langues={<SelecteurLangue langue={langue} page={page} metier={metier} />}
          />
        </div>
      </div>
    </header>
  )
}
