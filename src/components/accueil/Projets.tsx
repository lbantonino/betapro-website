import Link from 'next/link'
import type { ReactNode } from 'react'
import { IMAGES, type CleImage } from '@/content/images'
import { METIERS, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'

/* Les métiers qu'on peut demander seuls, sans construire ni tout rénover. */
const METIERS_SEULS = METIERS.filter((m) => m.id !== 'construction-neuve' && m.id !== 'renovation-complete')

const bouton =
  'inline-flex min-h-12 items-center rounded-coin border border-rouge px-6 text-base font-semibold text-white no-underline transition-colors hover:bg-rouge'
const lienTexte =
  'text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px] hover:decoration-white'

function Carte({ haut, titre, texte, actions }: { haut: ReactNode; titre: string; texte: string; actions: ReactNode }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-coin bg-surface">
      {haut}
      <div className="flex flex-1 flex-col p-7 md:p-9">
        <h3 className="titre m-0 text-[clamp(30px,2.6vw,38px)] leading-[1.05]">{titre}</h3>
        <div aria-hidden="true" className="my-5 h-[3px] w-14 bg-rouge" />
        <p className="m-0 text-[17px] leading-[1.6] text-texte-2">{texte}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-7 gap-y-4 pt-8">{actions}</div>
      </div>
    </article>
  )
}

function PhotoCarte({ cle, langue }: { cle: CleImage; langue: Langue }) {
  const image = IMAGES[cle]
  return (
    <div className="relative aspect-[16/10] overflow-hidden">
      <Photo
        publicId={image.publicId}
        alt={image.alt[langue]}
        largeurs={[480, 800, 1200]}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        position={image.position}
        className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.4)_brightness(.8)] group-hover:[filter:grayscale(0)_brightness(.85)] motion-safe:group-hover:scale-[1.02]"
      />
    </div>
  )
}

/* Sous les métiers, les trois façons de faire appel à BetaPro : construire,
   tout rénover, ou un seul service. La troisième carte liste les métiers
   qu'on peut demander seuls. */
export function Projets({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  const p = t.accueil.projets
  const parler = (
    <a href="#rappel" className={bouton}>
      {t.boutons.parlerProjet}
    </a>
  )
  const voir = (id: MetierId, libelle: string) => (
    <Link href={chemin('metier', langue, id)} className={lienTexte}>
      {libelle}
    </Link>
  )
  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
      <Carte
        haut={<PhotoCarte cle="services" langue={langue} />}
        titre={p.construire.titre}
        texte={p.construire.texte}
        actions={
          <>
            {parler}
            {voir('construction-neuve', p.construire.lien)}
          </>
        }
      />
      <Carte
        haut={<PhotoCarte cle="renovationComplete" langue={langue} />}
        titre={p.renover.titre}
        texte={p.renover.texte}
        actions={
          <>
            {parler}
            {voir('renovation-complete', p.renover.lien)}
          </>
        }
      />
      <div className="sm:col-span-2 lg:col-span-1 [&>article]:h-full">
        <Carte
          haut={
            <ul className="m-0 grid list-none grid-cols-1 content-center gap-x-6 border-b border-bordure bg-[#1b1818] p-5 min-[420px]:grid-cols-2 sm:p-7 lg:aspect-[16/10]">
              {METIERS_SEULS.map((m) => (
                <li key={m.id}>
                  <Link
                    href={chemin('metier', langue, m.id)}
                    className="flex min-h-12 items-center gap-3 border-b border-bordure py-2 text-[15px] leading-tight font-medium text-white no-underline transition-colors hover:text-texte"
                  >
                    <span aria-hidden="true" className="h-[3px] w-3 shrink-0 bg-rouge" />
                    {m.nom[langue]}
                  </Link>
                </li>
              ))}
            </ul>
          }
          titre={p.unService.titre}
          texte={p.unService.texte}
          actions={parler}
        />
      </div>
    </div>
  )
}
