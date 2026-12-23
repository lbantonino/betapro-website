import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { cheminEcran, clesDeLEcran } from '@/lib/admin/ecrans'
import type { Role } from '@/lib/admin/personnes'
import { urlImage } from '@/lib/photos/url'
import { FUSEAU } from '@/lib/temps'
import { BoutonRouvrir, PiedAccueil, type ActionsAccueilProps } from './ActionsAccueil'
import { Fleche, INDISPONIBLE, pluriel } from './ecrans/CadreEcran'
import { classeEcran } from './gabarits'
import { Selon } from './Selon'

export type AccueilAdminProps = {
  prenom: string
  role: Role
  prenomClient: string
  expireLe: string
  /** null : la lecture a échoué, la carte le dit au lieu d'afficher un faux 0. Vignettes : des identifiants Cloudinary, 3 au plus. */
  galerie: { nb: number; surLeSite: number; vignettes: string[] } | null
  /** null : les photos fixes n'ont pas pu être lues. */
  vignettesSite: { accueil: string[]; services: string[]; contact: string[] } | null
  /** Réalisations à la corbeille ; 0 cache le lien. */
  nbCorbeille: number
  clientBloqueDepuis: string | null
  actions: ActionsAccueilProps
}

function dateLongue(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: FUSEAU })
}

/* « 18/12 à 14 h 32 », à l'heure de Bruxelles. */
function dateEtHeure(iso: string): string {
  const d = new Date(iso)
  const jour = d.toLocaleDateString('fr-BE', { day: '2-digit', month: '2-digit', timeZone: FUSEAU })
  const heure = d.toLocaleTimeString('fr-BE', { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone: FUSEAU })
  const [h, m] = heure.split(':')
  return `${jour} à ${h} h ${m}`
}

/* Les photos d'une carte, sur téléphone : de petites vignettes à droite. */
function Vignettes({ ids }: { ids: string[] }) {
  return (
    <span className="flex flex-none lg:hidden" aria-hidden="true">
      {ids.slice(0, 3).map((id, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- petites vignettes déjà optimisées par Cloudinary
        <img
          key={`${i}-${id}`}
          src={urlImage(id, { largeur: 80, hauteur: 80 })}
          alt=""
          width={40}
          height={40}
          className={`size-10 rounded-[4px] border-2 border-surface object-cover ${i > 0 ? '-ml-3.5' : ''}`}
        />
      ))}
    </span>
  )
}

/* Les mêmes photos, sur ordinateur : une grande et deux petites, en haut de la
   carte. Chargées seulement là où elles se voient (lazy, dans un bloc caché). */
function Mosaique({ ids }: { ids: string[] }) {
  if (ids.length === 0) {
    return (
      <span aria-hidden="true" className="hidden aspect-[16/7] items-center justify-center bg-champ text-[#5a5353] lg:flex">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="2" />
          <path d="m21 16-5-5-9 9" />
        </svg>
      </span>
    )
  }
  const trois = ids.length > 2
  return (
    <span aria-hidden="true" className={`hidden aspect-[16/7] min-h-0 gap-[3px] lg:grid ${trois ? 'grid-cols-[2fr_1fr] grid-rows-2' : 'auto-cols-fr grid-flow-col'}`}>
      {ids.slice(0, 3).map((id, i) => {
        const grande = !trois || i === 0
        const url = (x: 1 | 2) => urlImage(id, grande ? { largeur: 400 * x, hauteur: 264 * x } : { largeur: 200 * x, hauteur: 132 * x })
        return (
          // eslint-disable-next-line @next/next/no-img-element -- photos déjà optimisées par Cloudinary
          <img key={`${i}-${id}`} src={url(1)} srcSet={`${url(1)} 1x, ${url(2)} 2x`} alt="" loading="lazy" className={`size-full min-h-0 object-cover ${trois && i === 0 ? 'row-span-2' : ''}`} />
        )
      })}
    </span>
  )
}

const classeCarte =
  'flex min-h-[88px] items-center gap-3.5 rounded-coin border border-bordure bg-surface py-0 pr-4 pl-5 text-white no-underline lg:hover:border-[#5a5353]'

/* Une carte du menu : une page du site, son résumé et quelques-unes de ses photos. */
function CartePage({ href, titre, resume, vignettes }: { href: string; titre: string; resume: string | null; vignettes: string[] | null }) {
  const ids = resume !== null && vignettes ? vignettes : []
  return (
    <Link href={href} className={`${classeCarte} lg:flex-col lg:items-stretch lg:gap-0 lg:overflow-hidden lg:p-0`}>
      <Mosaique ids={ids} />
      <span className="flex flex-1 flex-col gap-1 lg:flex-none lg:flex-row lg:items-baseline lg:justify-between lg:gap-4 lg:px-5 lg:py-[18px]">
        <span className="text-[19px] font-semibold lg:text-[21px] lg:leading-tight">{titre}</span>
        <span className="text-sm text-texte-2 lg:text-right lg:text-[15px]">{resume ?? INDISPONIBLE}</span>
      </span>
      {ids.length > 0 && <Vignettes ids={ids} />}
      <Fleche className="lg:hidden" />
    </Link>
  )
}

export function AccueilAdmin(p: AccueilAdminProps) {
  const bloque = p.role === 'developpeur' && p.clientBloqueDepuis !== null
  return (
    <div className={classeEcran}>
      <header className="flex h-16 items-center gap-2.5 border-b border-bordure px-5 lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto" />
        <span className="font-titre text-[13px] font-medium tracking-[0.32em] text-texte-2 uppercase">Admin</span>
      </header>

      <main className="flex flex-col gap-7 px-5 pt-7 lg:gap-9 lg:p-0">
        <div className="flex flex-col gap-1.5">
          <h1 className="titre m-0 text-[36px] leading-[1.05] lg:text-[52px]">Bonjour {p.prenom}</h1>
          <p className="m-0 text-sm text-texte-2 lg:text-base">
            Connecté sur <Selon telephone="ce téléphone" ordinateur="cet ordinateur" /> jusqu&apos;au {dateLongue(p.expireLe)}.
          </p>
        </div>

        {bloque && (
          <section className="flex flex-col gap-3 rounded-coin border border-rouge bg-surface p-[18px] lg:max-w-[760px] lg:p-6 lg:[&>button]:self-start lg:[&>button]:px-6">
            <h2 className="m-0 text-[17px] font-semibold text-white">L&apos;accès de {p.prenomClient} est bloqué</h2>
            <p className="m-0 text-[15px] leading-normal">
              Depuis le {dateEtHeure(p.clientBloqueDepuis!)}, avec « Déconnecter tous les appareils ». Rouvrez-le quand
              il a changé le mot de passe de sa boîte Hotmail et activé la vérification en deux étapes.
            </p>
            <BoutonRouvrir rouvrir={p.actions.rouvrir} prenomClient={p.prenomClient} />
          </section>
        )}

        <nav aria-label="Menu de l'admin" className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-5">
          {/* Sur ordinateur, ce bouton est toujours là, dans la colonne de navigation. */}
          <Link
            href="/admin/ajouter"
            className="flex min-h-28 items-center gap-4 rounded-coin bg-rouge px-5 text-white no-underline hover:bg-rouge-survol lg:hidden"
          >
            <span className="flex size-[52px] flex-none items-center justify-center rounded-coin bg-black/20">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-[21px] leading-[1.15] font-semibold">Ajouter des réalisations</span>
              <span className="text-[15px] text-[#f6e4e4]">Depuis la galerie ou l&apos;appareil photo</span>
            </span>
          </Link>

          <CartePage
            href={cheminEcran('accueil')}
            titre="Accueil"
            resume={p.vignettesSite && pluriel(clesDeLEcran('accueil').length, 'photo')}
            vignettes={p.vignettesSite?.accueil ?? null}
          />
          <CartePage
            href={cheminEcran('services')}
            titre="Services"
            resume={p.vignettesSite && pluriel(METIERS.length, 'service')}
            vignettes={p.vignettesSite?.services ?? null}
          />
          <CartePage
            href={cheminEcran('realisations')}
            titre="Réalisations"
            resume={p.galerie && `${pluriel(p.galerie.nb, 'photo')}, ${p.galerie.surLeSite} sur le site`}
            vignettes={p.galerie?.vignettes ?? null}
          />
          <CartePage
            href={cheminEcran('contact')}
            titre="Contact"
            resume={p.vignettesSite && pluriel(clesDeLEcran('contact').length, 'photo')}
            vignettes={p.vignettesSite?.contact ?? null}
          />
          <Link href="/admin/coordonnees" className={`${classeCarte} lg:col-span-2 lg:min-h-[76px]`}>
            <span className="flex flex-1 flex-col gap-1 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
              <span className="text-[19px] font-semibold lg:text-[21px] lg:leading-tight">Mes coordonnées</span>
              <span className="text-sm text-texte-2 lg:text-[15px]">Téléphone, e-mail, adresse, horaires</span>
            </span>
            <Fleche />
          </Link>
        </nav>

        {p.nbCorbeille > 0 && (
          <Link href="/admin/corbeille" className="flex min-h-11 items-center self-start text-[15px] text-texte-2 underline underline-offset-4 hover:text-white lg:hidden">
            Corbeille ({p.nbCorbeille})
          </Link>
        )}
      </main>

      <PiedAccueil role={p.role} prenomClient={p.prenomClient} actions={p.actions} />
    </div>
  )
}
