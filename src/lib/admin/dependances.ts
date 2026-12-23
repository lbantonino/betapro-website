import { type DependancesCoordonnees } from '@/lib/coordonnees/enregistrer'
import { expediteurParDefaut } from '@/lib/emails/envoi'
import { chercherRealisations } from '@/lib/photos/chercher'
import { type DependancesPhotosSite } from '@/lib/photosSite/choix'
import { stockageParDefaut } from '@/lib/stockage'
import { espaceAdmin } from './espace'
import { personnesAutorisees } from './personnes'
import { ecrivainCloudinary, type DependancesRealisations } from './realisations'
import { traducteurDeepl, type DependancesTraduction } from './traduction'

/* Les fabriques des dépendances des actions sur les réalisations, partagées
   par les écrans qui publient, modifient ou lisent l'état de la traduction. */

export function dependancesTraduction(): DependancesTraduction {
  const cle = process.env.DEEPL_API_KEY
  return {
    /* Sans clé, pas de traduction automatique : la traduction à la main devient obligatoire. */
    traducteur: cle ? traducteurDeepl(cle) : null,
    stockage: stockageParDefaut(espaceAdmin().magasin),
    expediteur: expediteurParDefaut(),
    emailDeveloppeur: personnesAutorisees().find((p) => p.role === 'developpeur')?.email ?? '',
  }
}

export function dependancesRealisations(): DependancesRealisations {
  const espace = espaceAdmin()
  return {
    lister: () => chercherRealisations(espace),
    ecrivain: ecrivainCloudinary(),
    espace,
    traduction: dependancesTraduction(),
    maintenant: () => new Date(),
  }
}

export function dependancesPhotosSite(): DependancesPhotosSite {
  const espace = espaceAdmin()
  return {
    stockage: stockageParDefaut(espace.magasin),
    espace,
    traduction: dependancesTraduction(),
    maintenant: () => new Date(),
  }
}

export function dependancesCoordonnees(): DependancesCoordonnees {
  return {
    stockage: stockageParDefaut(espaceAdmin().magasin),
    traduction: dependancesTraduction(),
    maintenant: () => new Date(),
  }
}
