'use client'

import Link from 'next/link'
import { classeBoutonPlein, Panneau } from '@/components/admin/CadreAdmin'

/* Le filet de l'admin : si une page plante malgré tout, la personne voit un
   message en français et peut réessayer, jamais l'écran d'erreur de Next.
   Le message de l'erreur n'est jamais affiché. */
export default function ErreurAdmin({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center gap-5 px-6">
      <Panneau icone="horloge" titre="Un petit souci" role="alert">
        <p className="m-0 text-base leading-normal text-white">Un problème technique empêche d&apos;afficher cette page.</p>
      </Panneau>
      <button type="button" onClick={() => retry()} className={classeBoutonPlein}>
        Réessayer
      </button>
      <div className="flex justify-center gap-6 text-base">
        <Link href="/admin" className="text-white underline underline-offset-2">
          Retour à l&apos;accueil
        </Link>
        <Link href="/admin/connexion" className="text-white underline underline-offset-2">
          Se reconnecter
        </Link>
      </div>
    </main>
  )
}
