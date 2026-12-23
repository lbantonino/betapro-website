import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'
import { CadreEntete } from './CadreEntete'
import { CarreAutreProjet } from './CarreAutreProjet'
import { liensMenu, motAutre, motCourant, pageDuMenu, type ContextePage } from './liens'
import { MenuPleinEcran } from './MenuPleinEcran'
import { RangeeGlissable } from './RangeeGlissable'
import { SelecteurLangue } from './SelecteurLangue'
import { SousMenuServices } from './SousMenuServices'
import { VignetteMetier } from './VignetteMetier'

/* Sur la barre rouge, le logo rouge et gris passe tout en blanc. */
const logoBlanc = 'transition-[filter] duration-300 barre-rouge:brightness-0 barre-rouge:invert'

type Props = ContextePage & { galerieVisible: boolean; images: ImagesSite }

/* L'en-tête : une barre sans contour, collée en haut de l'écran, d'un bord
   à l'autre, sur toutes les pages. Sur ordinateur et tablette : le logo,
   Accueil, Services, Réalisations, Contact et FR / NL ; le mot de la page en
   cours en rouge. Sur téléphone : le logo et le bouton ☰. La barre est noire ;
   sur ordinateur seulement, elle devient rouge dès qu'elle arrive sur le fond
   noir de la page, le logo en blanc et le mot de la page en cours en noir
   (CadreEntete, variante « barre-rouge »). « Services » déroule un panneau de
   la même couleur que la barre, sur toute la largeur de l'écran ; le bouton ☰
   ouvre un menu noir plein écran (MenuPleinEcran). Les panneaux s'ouvrent
   derrière la barre (--barre : dans globals.css). */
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
    <CadreEntete sansPhoto={page === 'mentions' || page === 'confidentialite'}>
      <div
        data-barre
        className="marges pointer-events-auto bg-noir transition-colors duration-300 barre-rouge:bg-rouge"
      >
        <div className="conteneur flex h-(--barre) items-center justify-between gap-6">
          <Link
            href={chemin('accueil', langue)}
            aria-label={t.menu.accueil}
            className="flex items-center gap-2.5 no-underline md:gap-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/monogramme.webp" alt="" width={30} height={46} className={`h-8 w-auto md:h-9 ${logoBlanc}`} />
            {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
            <img src="/logo/nom.webp" alt="" width={115} height={17} className={`h-[12px] w-auto md:h-[14px] ${logoBlanc}`} />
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
                        l.page === courante ? motCourant : motAutre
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
      </div>
    </CadreEntete>
  )
}
