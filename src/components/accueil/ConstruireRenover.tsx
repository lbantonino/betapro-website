import Link from 'next/link'
import { IMAGES, type CleImage } from '@/content/images'
import { metierParId, type MetierId } from '@/content/metiers'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { chemin } from '@/lib/routes'
import { Photo } from '../Photo'

const PROJETS: { metier: MetierId; image: CleImage }[] = [
  { metier: 'construction-neuve', image: 'constructionNeuve' },
  { metier: 'renovation-complete', image: 'renovationComplete' },
]

/* Les deux grands projets, côte à côte sous les métiers : construire une
   maison, ou rénover une maison entière. Chacun mène à sa page et au
   rappel. */
export function ConstruireRenover({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  return (
    <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2">
      {PROJETS.map(({ metier: id, image: cle }) => {
        const metier = metierParId(id)
        const image = IMAGES[cle]
        return (
          <article key={id} className="group flex flex-col overflow-hidden rounded-coin bg-surface">
            <div className="relative aspect-[16/10] overflow-hidden">
              <Photo
                publicId={image.publicId}
                alt={image.alt[langue]}
                largeurs={[480, 800, 1200]}
                sizes="(min-width: 768px) 50vw, 100vw"
                position={image.position}
                className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-[600ms] ease-out [filter:grayscale(.4)_brightness(.8)] group-hover:[filter:grayscale(0)_brightness(.85)] motion-safe:group-hover:scale-[1.02]"
              />
            </div>
            <div className="flex flex-1 flex-col p-7 md:p-10">
              <h3 className="titre m-0 text-[clamp(30px,2.8vw,40px)] leading-[1.05]">{metier.nom[langue]}</h3>
              <div aria-hidden="true" className="my-5 h-[3px] w-14 bg-rouge" />
              <p className="m-0 max-w-[520px] text-[17px] leading-[1.6] text-texte-2">{metier.intro[langue]}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-7 gap-y-4 pt-8">
                <a
                  href="#rappel"
                  className="inline-flex min-h-12 items-center rounded-coin border border-rouge px-6 text-base font-semibold text-white no-underline transition-colors hover:bg-rouge"
                >
                  {t.boutons.parlerProjet}
                </a>
                <Link
                  href={chemin('metier', langue, id)}
                  className="text-base font-semibold text-white underline decoration-rouge decoration-2 underline-offset-[6px] hover:decoration-white"
                >
                  {t.services.voir}
                  <span className="sr-only"> : {metier.nom[langue]}</span>
                </Link>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
