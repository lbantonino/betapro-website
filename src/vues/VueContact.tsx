import { envoyerDevis, signerEnvoiPhotosDevis } from '@/app/actions'
import { SectionRappel } from '@/components/accueil/SectionRappel'
import { BandeauPage } from '@/components/BandeauPage'
import { FormulaireDevis } from '@/components/FormulaireDevis'
import { IconeRappel, IconeWhatsApp } from '@/components/Icones'
import {
  adressePostale,
  connue,
  ENTREPRISE,
  lienEmail,
  lienItineraire,
  lienTelephone,
  lienWhatsApp,
  telephoneAffiche,
  type Coordonnees,
} from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import type { ImagesSite } from '@/lib/photosSite/choix'

/* Un lien qui reste inactif (sans adresse) tant que sa valeur est inconnue. */
function LienSiConnu({ href, children, className }: { href: string | null; children: React.ReactNode; className?: string }) {
  return (
    <a
      href={href ?? undefined}
      aria-disabled={href ? undefined : 'true'}
      className={`${className ?? ''} ${href ? '' : 'cursor-not-allowed opacity-50'}`}
    >
      {children}
    </a>
  )
}

/* Les coordonnées, dans une carte en verre fumé posée sur la photo du
   haut de page. */
function CarteCoordonnees({ langue, coordonnees }: { langue: Langue; coordonnees: Coordonnees }) {
  const t = TEXTES[langue]
  const c = t.contact
  const tel = lienTelephone(coordonnees)
  const email = lienEmail(coordonnees)
  const whatsapp = lienWhatsApp(coordonnees)
  const itineraire = lienItineraire(coordonnees)
  const lienTexte = 'text-white underline decoration-rouge decoration-2 underline-offset-[5px] hover:decoration-white'
  return (
    <aside
      aria-labelledby="titre-coordonnees"
      className="w-full shrink-0 rounded-coin bg-black/65 p-6 backdrop-blur-md sm:p-7 lg:w-[400px]"
    >
      <h2 id="titre-coordonnees" className="titre m-0 text-[24px] leading-tight">
        {c.coordonnees}
      </h2>
      <dl className="mt-6 mb-0 grid gap-x-6 gap-y-4 text-[16px] sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <dt className="text-[13px] text-texte-2">{c.telephone}</dt>
          <dd className="m-0 mt-0.5 font-semibold">
            {tel ? (
              <a href={tel} className={lienTexte}>
                {telephoneAffiche(coordonnees)}
              </a>
            ) : (
              telephoneAffiche(coordonnees)
            )}
          </dd>
        </div>
        <div>
          <dt className="text-[13px] text-texte-2">{c.email}</dt>
          <dd className="m-0 mt-0.5 font-semibold break-all">
            {email ? (
              <a href={email} className={lienTexte}>
                {coordonnees.email}
              </a>
            ) : (
              coordonnees.email
            )}
          </dd>
        </div>
        <div>
          <dt className="text-[13px] text-texte-2">{c.adresse}</dt>
          <dd className="m-0 mt-0.5">
            {adressePostale(coordonnees)}
            {itineraire && (
              <>
                <br />
                <a href={itineraire} className={`mt-1 inline-block font-semibold ${lienTexte}`}>
                  {t.boutons.itineraire}
                </a>
              </>
            )}
          </dd>
        </div>
        {connue(coordonnees.horaires[langue]) && (
          <div>
            <dt className="text-[13px] text-texte-2">{c.horaires}</dt>
            <dd className="m-0 mt-0.5">{coordonnees.horaires[langue]}</dd>
          </div>
        )}
        <div>
          <dt className="text-[13px] text-texte-2">{c.numeroEntreprise}</dt>
          <dd className="m-0 mt-0.5">{ENTREPRISE.bce}</dd>
        </div>
      </dl>
      <LienSiConnu
        href={whatsapp}
        className="mt-6 flex min-h-12 items-center justify-center gap-2.5 rounded-coin border border-white/20 text-base font-semibold text-white no-underline transition-colors hover:border-white hover:bg-white/5"
      >
        <IconeWhatsApp />
        <span>{t.boutons.whatsapp}</span>
      </LienSiConnu>
    </aside>
  )
}

/* Contact : en haut, les deux façons de nous joindre et les coordonnées ;
   puis le rappel complet, puis la demande de devis. */
export function VueContact({
  langue,
  images,
  coordonnees,
}: {
  langue: Langue
  images: ImagesSite
  coordonnees: Coordonnees
}) {
  const t = TEXTES[langue]
  const bouton = 'inline-flex min-h-12 items-center gap-2.5 rounded-coin px-6 text-base font-semibold text-white no-underline transition-colors'
  return (
    <>
      <BandeauPage
        langue={langue}
        images={images}
        titre={t.menu.contact}
        intro={t.contact.intro}
        image="contact"
        actions={
          <>
            <a href="#rappel" className={`${bouton} bg-rouge hover:bg-rouge-survol`}>
              <IconeRappel />
              {t.boutons.etreRappele}
            </a>
            <a href="#devis" className={`${bouton} border border-white/40 hover:border-white hover:bg-white/5`}>
              {t.boutons.demanderDevis}
            </a>
          </>
        }
        encart={<CarteCoordonnees langue={langue} coordonnees={coordonnees} />}
      />

      <div className="pt-20 md:pt-28">
        <SectionRappel langue={langue} images={images} coordonnees={coordonnees} variante="contact" />
      </div>

      <section id="devis" aria-labelledby="titre-devis" className="marges pb-20 md:pb-28">
        <div className="conteneur rounded-coin bg-surface p-6 sm:p-10 lg:p-14">
          <h2 id="titre-devis" className="titre-section m-0">
            {t.devis.titre}
          </h2>
          <p className="mt-4 mb-0 max-w-[620px] text-[17px] leading-[1.6] text-texte-2">{t.devis.intro}</p>
          <FormulaireDevis langue={langue} coordonnees={coordonnees} action={envoyerDevis} signer={signerEnvoiPhotosDevis} />
        </div>
      </section>
    </>
  )
}
