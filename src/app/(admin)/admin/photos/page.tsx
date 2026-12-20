import Link from 'next/link'
import { ListePhotosSite } from '@/components/admin/ListePhotosSite'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { exigerSession } from '@/lib/admin/serveur'
import { lireChoix } from '@/lib/photosSite/choix'

/* Les 14 photos fixes du site, lues à neuf à chaque visite. */
export default async function PagePhotosDuSite() {
  await exigerSession()
  const choix = await lireChoix(dependancesPhotosSite().stockage)
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col">
      <header className="flex h-16 items-center justify-between border-b border-bordure pr-3 pl-2">
        <Link href="/admin" className="flex min-h-11 items-center gap-1.5 px-2 text-base text-texte-2 no-underline hover:text-white">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
          Accueil
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element -- logo statique */}
        <img src="/logo/nom.webp" alt="BetaPro" width={168} height={25} className="h-[22px] w-auto" />
      </header>
      <main className="flex flex-col gap-[26px] px-5 pt-6 pb-9">
        <div className="flex flex-col gap-1.5">
          <h1 className="titre m-0 text-[34px] leading-[1.05]">Photos du site</h1>
          <p className="m-0 text-[15px] leading-[1.45] text-texte">
            14 photos. Touchez-en une pour la remplacer. Une photo du site ne peut pas être supprimée.
          </p>
        </div>
        <ListePhotosSite choix={choix} />
      </main>
    </div>
  )
}
