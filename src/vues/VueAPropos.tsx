import { BandeauPage } from '@/components/BandeauPage'
import { ENTREPRISE } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'

/* À propos : Salvatore et son équipe, les 4 étapes d'un chantier, la zone
   d'intervention. Aucun chiffre inventé : les années restent entre crochets
   tant que Salvatore ne les a pas données. */
export function VueAPropos({ langue }: { langue: Langue }) {
  const t = TEXTES[langue]
  const a = t.aPropos
  return (
    <>
      <BandeauPage langue={langue} titre={t.menu.aPropos} intro={a.intro} image="aPropos" />

      <section aria-labelledby="titre-equipe" className="marges py-20 md:py-28">
        <div className="conteneur grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 id="titre-equipe" className="titre-section m-0">
            {a.equipeTitre}
          </h2>
          <div className="grid max-w-[640px] gap-5 text-[18px] leading-[1.65]">
            {a.equipe.map((paragraphe) => (
              <p key={paragraphe} className="m-0">
                {paragraphe.replace('{depuis}', ENTREPRISE.depuis)}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="titre-etapes" className="marges bg-surface py-20 md:py-28">
        <div className="conteneur">
          <h2 id="titre-etapes" className="titre-section m-0 mb-10 md:mb-14">
            {a.etapesTitre}
          </h2>
          <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {a.etapes.map((etape, i) => (
              <li key={etape.titre} className="border-t-[3px] border-rouge bg-noir p-7">
                <span aria-hidden="true" className="titre block text-[56px] leading-none text-rouge">
                  {i + 1}
                </span>
                <span className="titre mt-6 block text-[26px] leading-tight">{etape.titre}</span>
                <span className="mt-3 block text-[16px] leading-[1.6] text-texte-2">{etape.texte}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="titre-zone" className="marges py-20 md:py-28">
        <div className="conteneur grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 id="titre-zone" className="titre-section m-0">
            {a.zoneTitre}
          </h2>
          <p className="m-0 max-w-[640px] text-[18px] leading-[1.65]">{a.zone}</p>
        </div>
      </section>
    </>
  )
}
