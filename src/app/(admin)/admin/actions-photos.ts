'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'
import type { CleImage } from '@/content/images'
import { dependancesPhotosSite } from '@/lib/admin/dependances'
import { avecSession } from '@/lib/admin/garde'
import type { ResultatAdmin } from '@/lib/admin/realisations'
import { sessionCourante } from '@/lib/admin/serveur'
import { chercherRealisations } from '@/lib/photos/chercher'
import { cloudinary, configurer } from '@/lib/photos/cloudinary'
import {
  estCleImage,
  modifierTexteAlt,
  remplacerPhoto,
  revenirPhotoAvant,
  type NouvellePhoto,
} from '@/lib/photosSite/choix'

/* Les actions des photos fixes du site. Comme celles des réalisations : la
   session est relue côté serveur, les arguments sont vérifiés, aucune
   exception ne remonte, et le site est rafraîchi tout de suite. */

type Reponse = ResultatAdmin | { etat: 'session_expiree' } | { etat: 'erreur_technique' }

const cleZod = z.string().refine(estCleImage)
const remplacementZod = z
  .object({
    publicId: z.string().min(1).max(300),
    position: z.string().max(20),
    altFr: z.string().max(2000),
    altNl: z.string().max(2000).optional(),
  })
  .strict()
const texteZod = z.object({ altFr: z.string().max(2000), altNl: z.string().max(2000) }).strict()

/* Un seul passage : session, vérification des arguments, écriture, rafraîchissement. */
function ecrire(valide: boolean, faire: () => Promise<ResultatAdmin>): Promise<Reponse> {
  return avecSession(sessionCourante, async (): Promise<Reponse> => {
    if (!valide) return { etat: 'erreur_technique' }
    try {
      const r = await faire()
      if (r.etat === 'ok') updateTag('photos-site')
      return r
    } catch (e) {
      console.error("La modification d'une photo du site a échoué.", e)
      return { etat: 'erreur_technique' }
    }
  })
}

/* La photo doit être directement dans un dossier de l'espace (site ou
   réalisations) : on n'interroge jamais Cloudinary sur un identifiant venu d'ailleurs. */
function dansLeDossierSite(publicId: string, dossier: string): boolean {
  const debut = `${dossier}/`
  if (!publicId.startsWith(debut)) return false
  const nom = publicId.slice(debut.length)
  return nom !== '' && !nom.includes('/')
}

export async function remplacerAction(cle: string, n: Omit<NouvellePhoto, 'largeur'>): Promise<Reponse> {
  const valide = remplacementZod.safeParse(n)
  const cleValide = cleZod.safeParse(cle)
  return ecrire(valide.success && cleValide.success, async () => {
    const d = dependancesPhotosSite()
    const saisie = valide.data as Omit<NouvellePhoto, 'largeur'>
    const nouvelle = { ...saisie, largeur: 0 }
    if (dansLeDossierSite(saisie.publicId, d.espace.dossierRealisations)) {
      /* Une réalisation : elle doit exister et ne pas être à la corbeille ;
         sa largeur vient de la liste des réalisations de l'espace. */
      const trouvee = (await chercherRealisations(d.espace)).find((p) => p.publicId === saisie.publicId && !p.corbeilleLe)
      if (!trouvee) return { etat: 'refuse', raison: 'introuvable' }
      nouvelle.largeur = trouvee.largeur
    } else if (dansLeDossierSite(saisie.publicId, d.espace.dossierSite)) {
      if (!configurer()) throw new Error('Cloudinary n’est pas configuré.')
      /* La largeur vient de Cloudinary, jamais du navigateur. */
      nouvelle.largeur = ((await cloudinary.api.resource(saisie.publicId)) as { width: number }).width
    } else {
      return { etat: 'refuse', raison: 'hors_dossier' }
    }
    return remplacerPhoto(cleValide.data as CleImage, nouvelle, d)
  })
}

export async function revenirAction(cle: string): Promise<Reponse> {
  const cleValide = cleZod.safeParse(cle)
  return ecrire(cleValide.success, () => revenirPhotoAvant(cleValide.data as CleImage, dependancesPhotosSite()))
}

export async function texteAltAction(cle: string, t: { altFr: string; altNl: string }): Promise<Reponse> {
  const cleValide = cleZod.safeParse(cle)
  const valide = texteZod.safeParse(t)
  return ecrire(cleValide.success && valide.success, () =>
    modifierTexteAlt(cleValide.data as CleImage, valide.data as { altFr: string; altNl: string }, dependancesPhotosSite()),
  )
}
