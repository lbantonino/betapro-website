'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'
import { dependancesCoordonnees } from '@/lib/admin/dependances'
import { avecSession } from '@/lib/admin/garde'
import { sessionCourante } from '@/lib/admin/serveur'
import { enregistrerCoordonnees, type ResultatCoordonnees, type SaisieCoordonnees } from '@/lib/coordonnees/enregistrer'

/* L'action de « Mes coordonnées ». Comme celles des photos : la session est
   relue côté serveur, les arguments sont vérifiés, aucune exception ne remonte,
   et le site est rafraîchi tout de suite. */

type Reponse = ResultatCoordonnees | { etat: 'session_expiree' } | { etat: 'erreur_technique' }

/* Les longueurs réelles (120) sont jugées par enregistrerCoordonnees ; ici, une simple limite de sécurité. */
const texte = z.string().max(2000)
const saisieZod = z
  .object({
    telephone: texte,
    whatsappMemeNumero: z.boolean(),
    whatsapp: texte,
    email: texte,
    adresse: texte,
    codePostal: texte,
    commune: texte,
    horairesFr: texte,
    horairesNl: texte,
  })
  .strict()

export async function enregistrerCoordonneesAction(s: SaisieCoordonnees): Promise<Reponse> {
  return avecSession(sessionCourante, async (): Promise<Reponse> => {
    const valide = saisieZod.safeParse(s)
    if (!valide.success) return { etat: 'erreur_technique' }
    try {
      const r = await enregistrerCoordonnees(valide.data, dependancesCoordonnees())
      if (r.etat === 'ok') updateTag('coordonnees')
      return r
    } catch (e) {
      console.error('L’enregistrement des coordonnées a échoué.', e)
      return { etat: 'erreur_technique' }
    }
  })
}
