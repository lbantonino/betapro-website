/* La page 404, aux deux langues : on ne sait pas laquelle le visiteur
   cherchait. Des liens <a> simples, la page pouvant être servie hors du
   routeur de Next. */
export function PageIntrouvable() {
  const bouton =
    'inline-flex min-h-[52px] items-center justify-center rounded-coin px-7 text-base font-semibold text-white no-underline transition-colors'
  return (
    <main className="marges flex min-h-dvh flex-col justify-center py-16">
      <div className="conteneur">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo fixe, déjà optimisé */}
        <img src="/logo/nom.webp" alt="BetaPro" width={172} height={25} className="mb-16 h-auto w-[172px]" />
        <h1 className="titre m-0 text-[clamp(40px,4.6vw,64px)] leading-[0.95]">
          <span lang="fr-BE" className="block">
            Page introuvable
          </span>
          <span lang="nl-BE" className="block text-texte-2">
            Pagina niet gevonden
          </span>
        </h1>
        <div aria-hidden="true" className="my-8 h-[3px] w-16 bg-rouge" />
        <p className="m-0 max-w-[560px] text-[17px] leading-[1.6]">
          <span lang="fr-BE">Cette page n&apos;existe pas ou plus.</span>{' '}
          <span lang="nl-BE" className="text-texte-2">
            Deze pagina bestaat niet (meer).
          </span>
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href="/fr" lang="fr-BE" className={`${bouton} bg-rouge hover:bg-rouge-survol`}>
            Retour à l&apos;accueil
          </a>
          <a href="/nl" lang="nl-BE" className={`${bouton} border border-bordure hover:border-white`}>
            Naar de startpagina
          </a>
        </div>
      </div>
    </main>
  )
}
