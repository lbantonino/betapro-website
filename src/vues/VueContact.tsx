import { envoyerDevis, envoyerRappel, signerEnvoiPhotosDevis } from '@/app/actions'
import { BandeauPage } from '@/components/BandeauPage'
import { FormulaireDevis } from '@/components/FormulaireDevis'
import { FormulaireRappel } from '@/components/FormulaireRappel'
import { IconeWhatsApp } from '@/components/Icones'
import { adressePostale, connue, ENTREPRISE, lienEmail, lienItineraire, lienTelephone, lienWhatsApp } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'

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

/* Contact : le rappel complet à gauche, les coordonnées à droite, puis la
   demande de devis. */
export function VueContact({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  const c = t.contact
  const tel = lienTelephone()
  const email = lienEmail()
  const whatsapp = lienWhatsApp()
  const itineraire = lienItineraire()
  const lienTexte = 'text-white underline decoration-rouge decoration-2 underline-offset-[5px]'
  return (
    <>
      <BandeauPage langue={langue} titre={t.menu.contact} intro={c.intro} image="rappel" />

      <div className="marges py-20 md:py-28">
        <div className="conteneur grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <section id="rappel" aria-labelledby="titre-rappel" className="scroll-mt-6">
            <h2 id="titre-rappel" className="titre-section m-0">
              {t.rappel.titre}
            </h2>
            <p className="mt-4 mb-0 max-w-[560px] text-[17px] leading-[1.6] text-texte-2">{t.rappel.intro}</p>
            <FormulaireRappel langue={langue} variante="contact" action={envoyerRappel} />
          </section>

          <aside aria-labelledby="titre-coordonnees" className="self-start bg-surface p-8 md:p-10">
            <h2 id="titre-coordonnees" className="titre m-0 text-[28px] leading-tight">
              {c.coordonnees}
            </h2>
            <dl className="mt-8 mb-0 grid gap-6 text-[17px]">
              <div>
                <dt className="text-[14px] text-texte-2">{c.telephone}</dt>
                <dd className="m-0 mt-1 font-semibold">
                  {tel ? (
                    <a href={tel} className={lienTexte}>
                      {ENTREPRISE.telephoneAffiche}
                    </a>
                  ) : (
                    ENTREPRISE.telephoneAffiche
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[14px] text-texte-2">{c.email}</dt>
                <dd className="m-0 mt-1 font-semibold">
                  {email ? (
                    <a href={email} className={lienTexte}>
                      {ENTREPRISE.email}
                    </a>
                  ) : (
                    ENTREPRISE.email
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[14px] text-texte-2">{c.adresse}</dt>
                <dd className="m-0 mt-1">
                  {adressePostale()}
                  {itineraire && (
                    <>
                      <br />
                      <a href={itineraire} className={`mt-2 inline-block font-semibold ${lienTexte}`}>
                        {t.boutons.itineraire}
                      </a>
                    </>
                  )}
                </dd>
              </div>
              {connue(ENTREPRISE.horaires[langue]) && (
                <div>
                  <dt className="text-[14px] text-texte-2">{c.horaires}</dt>
                  <dd className="m-0 mt-1">{ENTREPRISE.horaires[langue]}</dd>
                </div>
              )}
              <div>
                <dt className="text-[14px] text-texte-2">{c.numeroEntreprise}</dt>
                <dd className="m-0 mt-1">{ENTREPRISE.bce}</dd>
              </div>
            </dl>
            <LienSiConnu
              href={whatsapp}
              className="mt-8 flex min-h-[52px] items-center justify-center gap-2.5 border border-bordure text-base font-semibold text-white no-underline transition-colors hover:border-white"
            >
              <IconeWhatsApp />
              <span>{t.boutons.whatsapp}</span>
            </LienSiConnu>
          </aside>
        </div>
      </div>

      <section id="devis" aria-labelledby="titre-devis" className="marges scroll-mt-6 bg-surface py-20 md:py-28">
        <div className="conteneur">
          <div className="max-w-[880px]">
            <h2 id="titre-devis" className="titre-section m-0">
              {t.devis.titre}
            </h2>
            <p className="mt-4 mb-0 max-w-[620px] text-[17px] leading-[1.6] text-texte-2">{t.devis.intro}</p>
            <FormulaireDevis langue={langue} action={envoyerDevis} signer={signerEnvoiPhotosDevis} />
          </div>
        </div>
      </section>
    </>
  )
}
