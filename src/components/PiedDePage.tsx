import Link from 'next/link'
import { adressePostale, ENTREPRISE, lienTelephone, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import { LANGUES, LOCALE } from '@/lib/i18n'
import { alternatives, chemin } from '@/lib/routes'
import { liensMenu, type ContextePage } from './liens'

const NOM_LANGUE = { fr: 'Français', nl: 'Nederlands' } as const

type Props = ContextePage & { galerieVisible: boolean; coordonnees: Coordonnees }

/* Le pied de page : quatre colonnes espacées de façon égale, le logo
   collé à gauche et l'entreprise collée à droite ; puis les liens légaux
   et l'autre langue. */
export function PiedDePage({ langue, page, metier, galerieVisible, coordonnees }: Props) {
  const t = TEXTES[langue].piedDePage
  const tel = lienTelephone(coordonnees)
  const emailConnu = !coordonnees.email.includes('[')
  const autre = LANGUES.find((l) => l !== langue)!
  const titre = 'mb-3 text-[15px] font-semibold text-white'
  return (
    <footer className="marges border-t border-bordure pt-16 pb-10 md:pt-[72px]">
      <div className="conteneur">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 text-[15px] leading-[1.9] sm:grid-cols-3 lg:flex lg:justify-between lg:gap-10">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
          <img
            src="/logo/logo-complet.webp"
            alt="BetaPro, construction et rénovation"
            width={146}
            height={140}
            className="col-span-2 h-[72px] w-auto self-start sm:col-span-3 md:h-[84px]"
          />
          <nav aria-labelledby="pied-navigation">
            <h2 id="pied-navigation" className={titre}>
              {t.navigation}
            </h2>
            <ul className="m-0 list-none p-0">
              {liensMenu(langue, galerieVisible).map((l) => (
                <li key={l.page}>
                  <Link href={l.href} className="text-texte no-underline hover:text-white">
                    {l.libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className={titre}>{t.contact}</h2>
            <p className="m-0">
              {tel ? (
                <a href={tel} className="hover:text-white">
                  {telephoneAffiche(coordonnees)}
                </a>
              ) : (
                telephoneAffiche(coordonnees)
              )}
            </p>
            <p className="m-0">
              {emailConnu ? (
                <a href={`mailto:${coordonnees.email}`} className="hover:text-white">
                  {coordonnees.email}
                </a>
              ) : (
                coordonnees.email
              )}
            </p>
            <p className="m-0">{adressePostale(coordonnees)}</p>
          </div>
          <div>
            <h2 className={titre}>{t.entreprise}</h2>
            <p className="m-0">{ENTREPRISE.nom}</p>
            <p className="m-0">{ENTREPRISE.bce}</p>
            <p className="m-0">{t.zone}</p>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-4 border-t border-bordure pt-6 text-sm text-texte-2">
          <span>
            © {new Date().getFullYear()} {ENTREPRISE.nom}
          </span>
          <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0">
            <li>
              <Link href={chemin('mentions', langue)} className="text-texte hover:text-white">
                {t.mentions}
              </Link>
            </li>
            <li>
              <Link href={chemin('confidentialite', langue)} className="text-texte hover:text-white">
                {t.confidentialite}
              </Link>
            </li>
            <li>
              <a
                href={alternatives(page, metier)[autre]}
                hrefLang={LOCALE[autre]}
                lang={LOCALE[autre]}
                className="text-texte hover:text-white"
              >
                {NOM_LANGUE[autre]}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
