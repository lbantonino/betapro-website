import Link from 'next/link'
import type { ReactNode } from 'react'
import type { CleImage } from '@/content/images'
import { METIERS } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'

/* Les métiers qu'on peut demander seuls, sans construire ni tout rénover. */
const METIERS_SEULS = METIERS.filter((m) => m.id !== 'construction-neuve' && m.id !== 'renovation-complete')

const bouton =
  'inline-flex min-h-12 items-center rounded-coin bg-rouge px-6 text-base font-semibold text-white no-underline transition-colors hover:bg-rouge-survol'
const lienTexte =
  'text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px] hover:decoration-white'

/* Une carte : la photo en fond sur toute la carte, un dégradé sombre vers
   le bas, et le texte posé dessus, comme sur la page Services. */
function Carte({ fond, titre, texte, actions }: { fond: ReactNode; titre: string; texte: string; actions: ReactNode }) {
  return (
    <article className="group relative flex h-full min-h-[480px] flex-col justify-end overflow-hidden rounded-coin p-7 sm:min-h-[520px] md:p-9 lg:min-h-[580px]">
      {fond}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.05)_0%,rgba(0,0,0,.4)_38%,rgba(0,0,0,.92)_100%)]"
      />
      <div className="relative">
        <h3 className="titre m-0 text-[clamp(30px,2.6vw,40px)] leading-[1.02]">{titre}</h3>
        <div aria-hidden="true" className="my-5 h-[3px] w-12 bg-rouge transition-[width] duration-300 group-hover:w-20" />
        <p className="m-0 max-w-[520px] text-[16px] leading-[1.6] text-white/85 md:text-[17px]">{texte}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">{actions}</div>
      </div>
    </article>
  )
}

const zoomPhoto = 'transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04]'

function FondPhoto({ cle, langue, images }: { cle: CleImage; langue: Langue; images: ImagesSite }) {
  const image = images[cle]
  return (
    <Photo
      publicId={image.publicId}
      alt={image.alt[langue]}
      largeurs={[480, 800, 1200]}
      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      position={image.position}
      className={`absolute inset-0 h-full w-full object-cover ${zoomPhoto}`}
    />
  )
}

/* Le fond de la carte « Un seul service » : les photos des métiers qu'on
   peut demander seuls, en carrés. Les métiers ont leurs liens juste
   au-dessus, dans les tuiles : ici, les carrés ne sont qu'une image. */
function FondMetiers({ images }: { images: ImagesSite }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 grid grid-cols-2 grid-rows-3 gap-[3px] sm:grid-cols-3 sm:grid-rows-2 lg:grid-cols-2 lg:grid-rows-3 ${zoomPhoto}`}
    >
      {METIERS_SEULS.map((m) => {
        const image = images[m.image]
        return (
          <div key={m.id} className="relative min-h-0 overflow-hidden">
            <Photo
              publicId={image.publicId}
              alt=""
              largeurs={[240, 400, 640]}
              sizes="(min-width: 1024px) 17vw, (min-width: 640px) 33vw, 50vw"
              position={image.position}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        )
      })}
    </div>
  )
}

/* Sous les métiers, les trois façons de faire appel à BetaPro : construire,
   tout rénover, ou un seul service. */
export function Projets({ langue, images }: { langue: Langue; images: ImagesSite }) {
  const t = TEXTES[langue]
  const p = t.accueil.projets
  const parler = (
    <a href="#rappel" className={bouton}>
      {t.boutons.parlerProjet}
    </a>
  )
  const voir = (href: string, libelle: string) => (
    <Link href={href} className={lienTexte}>
      {libelle}
    </Link>
  )
  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-2 md:mt-16 md:gap-5 lg:grid-cols-3">
      <Carte
        fond={<FondPhoto cle="services" langue={langue} images={images} />}
        titre={p.construire.titre}
        texte={p.construire.texte}
        actions={
          <>
            {parler}
            {voir(chemin('metier', langue, 'construction-neuve'), p.construire.lien)}
          </>
        }
      />
      <Carte
        fond={<FondPhoto cle="renovationComplete" langue={langue} images={images} />}
        titre={p.renover.titre}
        texte={p.renover.texte}
        actions={
          <>
            {parler}
            {voir(chemin('metier', langue, 'renovation-complete'), p.renover.lien)}
          </>
        }
      />
      <div className="sm:col-span-2 lg:col-span-1">
        <Carte
          fond={<FondMetiers images={images} />}
          titre={p.unService.titre}
          texte={p.unService.texte}
          actions={
            <>
              {parler}
              {voir(chemin('services', langue), p.unService.lien)}
            </>
          }
        />
      </div>
    </div>
  )
}
