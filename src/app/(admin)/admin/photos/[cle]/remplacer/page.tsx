import { notFound } from 'next/navigation'
import { FormulaireRemplacementReel } from '@/components/admin/FormulaireRemplacementReel'
import type { PhotoChoisissable } from '@/components/admin/GrilleMesPhotos'
import { dependancesTraduction } from '@/lib/admin/dependances'
import { ecranPrincipal, retourVers } from '@/lib/admin/ecrans'
import { espaceAdmin } from '@/lib/admin/espace'
import { exigerSession } from '@/lib/admin/serveur'
import { traductionEpuisee } from '@/lib/admin/traduction'
import { chercherRealisations } from '@/lib/photos/chercher'
import { photosDemoAffichees, trierPhotos } from '@/lib/photos/selection'
import { estCleImage } from '@/lib/photosSite/choix'

/* Les réalisations proposées par « Choisir parmi mes photos » : publiées ou masquées,
   jamais celles de la corbeille, ni les démos quand PHOTOS_DEMO les masque. Triées comme
   la galerie. Une lecture qui échoue donne une grille vide. */
async function lireMesPhotos(): Promise<PhotoChoisissable[]> {
  try {
    const demoVisibles = photosDemoAffichees()
    return trierPhotos((await chercherRealisations(espaceAdmin())).filter((p) => !p.corbeilleLe && (demoVisibles || !p.demo))).map((p) => ({
      publicId: p.publicId,
      largeur: p.largeur,
      hauteur: p.hauteur,
      titreFr: p.titre.fr,
      titreNl: p.titre.nl,
      demo: p.demo,
    }))
  } catch (e) {
    console.error('Les réalisations ne peuvent pas être lues pour le choix de photo.', e)
    return []
  }
}

/* Le remplacement d'une photo fixe. Une clé inconnue donne la page 404.
   ?depuis=mes-photos ouvre le choix parmi les réalisations ; ?retour= suit la fiche. */
export default async function PageRemplacerPhoto({
  params,
  searchParams,
}: {
  params: Promise<{ cle: string }>
  searchParams: Promise<{ depuis?: string | string[]; retour?: string | string[] }>
}) {
  await exigerSession()
  const { cle } = await params
  if (!estCleImage(cle)) notFound()
  const { depuis, retour } = await searchParams
  const ouvrirMesPhotos = depuis === 'mes-photos'
  return (
    <FormulaireRemplacementReel
      cle={cle}
      traductionEpuisee={await traductionEpuisee(dependancesTraduction())}
      ouvrirMesPhotos={ouvrirMesPhotos}
      mesPhotos={ouvrirMesPhotos ? await lireMesPhotos() : []}
      retour={retourVers(retour, ecranPrincipal(cle))}
    />
  )
}
