import Link from 'next/link'
import { lienTelephone, lienWhatsApp, telephoneAffiche, type Coordonnees } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Langue } from '@/lib/i18n'
import { IconeRappel, IconeTelephone, IconeWhatsApp } from './Icones'
import { lienRappel } from './liens'

const classeCase =
  'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold text-white no-underline'

/* La barre fixée en bas des petits écrans : appeler, être rappelé, WhatsApp.
   Tant que le numéro est inconnu, les liens qui en dépendent restent inactifs. */
export function BarreMobile({ langue, coordonnees }: { langue: Langue; coordonnees: Coordonnees }) {
  const t = TEXTES[langue].barreMobile
  const tel = lienTelephone(coordonnees)
  const whatsapp = lienWhatsApp(coordonnees)
  return (
    <nav
      aria-label={t.libelle}
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-bordure bg-noir pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <a href={tel ?? undefined} aria-disabled={tel ? undefined : 'true'} className={classeCase}>
        <IconeTelephone />
        <span>{t.appeler}</span>
        {!tel && <span className="text-[11px] font-normal text-texte-2">{telephoneAffiche(coordonnees)}</span>}
      </a>
      <Link href={lienRappel(langue)} className={`${classeCase} bg-rouge hover:bg-rouge-survol`}>
        <IconeRappel />
        <span>{t.rappel}</span>
      </Link>
      <a
        href={whatsapp ?? undefined}
        aria-disabled={whatsapp ? undefined : 'true'}
        target={whatsapp ? '_blank' : undefined}
        rel={whatsapp ? 'noopener' : undefined}
        className={classeCase}
      >
        <IconeWhatsApp />
        <span>{t.whatsapp}</span>
      </a>
    </nav>
  )
}
