import type { Metadata } from 'next'
import Link from 'next/link'
import { CadreAdmin, classeBoutonPlein, Titre } from '@/components/admin/CadreAdmin'

export const metadata: Metadata = {
  title: 'Page introuvable · Admin BetaPro',
  robots: { index: false, follow: false },
}

/* Les notFound() de l'admin (réalisation inconnue, photo du site inconnue) :
   en français et dans le cadre de l'admin, jamais la page 404 anglaise de Next. */
export default function Introuvable() {
  return (
    <CadreAdmin interieur>
      <Titre grand={false}>Cette page n&apos;existe pas.</Titre>
      <Link href="/admin" className={`${classeBoutonPlein} no-underline`}>
        Retour au menu
      </Link>
    </CadreAdmin>
  )
}
