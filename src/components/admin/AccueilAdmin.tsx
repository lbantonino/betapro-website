import Link from 'next/link'
import { METIERS } from '@/content/metiers'
import { cheminEcran, clesDeLEcran } from '@/lib/admin/ecrans'
import type { Role } from '@/lib/admin/personnes'
import { FUSEAU } from '@/lib/temps'
import { BoutonRouvrir, PiedAccueil, type ActionsAccueilProps } from './ActionsAccueil'
import { Fleche, INDISPONIBLE, pluriel } from './ecrans/CadreEcran'

export type AccueilAdminProps = {
  prenom: string
  role: Role
  prenomClient: string
  expireLe: string
  /** null : la lecture a échoué, la carte le dit au lieu d'afficher un faux 0. Vignettes : 3 au plus. */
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

function Vignettes({ urls }: { urls: string[] }) {
  return (
    <span className="flex flex-none" aria-hidden="true">
      {urls.slice(0, 3).map((u, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- petites vignettes déjà optimisées par Cloudinary
        <img
          key={u}
          src={u}
          alt=""
          width={40}
          height={40}
          className={`size-10 rounded-[4px] border-2 border-surface object-cover ${i > 0 ? '-ml-3.5' : ''}`}
        />
      ))}
    </span>
  )
}

const classeCarte =
  'flex min-h-[88px] items-center gap-3.5 rounded-coin border border-bordure bg-surface py-0 pr-4 pl-5 text-white no-underline'

/* Une carte du menu : une page du site, son résumé et quelques vignettes. */
function CartePage({ href, titre, resume, vignettes }: { href: string; titre: string; resume: string | null; vignettes: string[] | null }) {
  return (
    <Link href={href} className={classeCarte}>
      <span className="flex flex-1 flex-col gap-1">
        <span className="text-[19px] font-semibold">{titre}</span>
        <span className="text-sm text-texte-2">{resume ?? INDISPONIBLE}</span>
      </span>
      {resume !== null && vignettes && <Vignettes urls={vignettes} />}
      <Fleche />
    </Link>
  )
}

export function AccueilAdmin(p: AccueilAdminProps) {
  const bloque = p.role === 'developpeur' && p.clientBloqueDepuis !== null
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col">
      <header className="flex h-16 items-center gap-2.5 border-b border-bordure px-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto" />
        <span className="font-titre text-[13px] font-medium tracking-[0.32em] text-texte-2 uppercase">Admin</span>
      </header>

      <main className="flex flex-col gap-7 px-5 pt-7">
        <div className="flex flex-col gap-1.5">
          <h1 className="titre m-0 text-[36px] leading-[1.05]">Bonjour {p.prenom}</h1>
          <p className="m-0 text-sm text-texte-2">Connecté sur ce téléphone jusqu&apos;au {dateLongue(p.expireLe)}.</p>
        </div>

        {bloque && (
          <section className="flex flex-col gap-3 rounded-coin border border-rouge bg-surface p-[18px]">
            <h2 className="m-0 text-[17px] font-semibold text-white">L&apos;accès de {p.prenomClient} est bloqué</h2>
            <p className="m-0 text-[15px] leading-normal">
              Depuis le {dateEtHeure(p.clientBloqueDepuis!)}, avec « Déconnecter tous les appareils ». Rouvrez-le quand
              il a changé le mot de passe de sa boîte Hotmail et activé la vérification en deux étapes.
            </p>
            <BoutonRouvrir rouvrir={p.actions.rouvrir} prenomClient={p.prenomClient} />
          </section>
        )}

        <nav aria-label="Menu de l'admin" className="flex flex-col gap-3">
          <Link
            href="/admin/ajouter"
            className="flex min-h-28 items-center gap-4 rounded-coin bg-rouge px-5 text-white no-underline hover:bg-rouge-survol"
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
          <Link href="/admin/coordonnees" className={classeCarte}>
            <span className="flex flex-1 flex-col gap-1">
              <span className="text-[19px] font-semibold">Mes coordonnées</span>
              <span className="text-sm text-texte-2">Téléphone, e-mail, adresse, horaires</span>
            </span>
            <Fleche />
          </Link>
        </nav>

        {p.nbCorbeille > 0 && (
          <Link href="/admin/corbeille" className="flex min-h-11 items-center self-start text-[15px] text-texte-2 underline underline-offset-4 hover:text-white">
            Corbeille ({p.nbCorbeille})
          </Link>
        )}
      </main>

      <PiedAccueil role={p.role} prenomClient={p.prenomClient} actions={p.actions} />
    </div>
  )
}
