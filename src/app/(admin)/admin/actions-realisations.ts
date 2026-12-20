'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'
import { estMetier } from '@/content/metiers'
import { dependancesRealisations } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { avecSession } from '@/lib/admin/garde'
import { publierRealisations, type ResultatAdmin, type SaisieRealisation } from '@/lib/admin/realisations'
import { sessionCourante } from '@/lib/admin/serveur'
import { signerEnvoiAdmin } from '@/lib/admin/signature'
import type { SignatureEnvoi } from '@/lib/photos/types'

/* Les actions de l'écran « Ajouter des réalisations ». Chacune relit la
   session côté serveur : on ne croit jamais le client. Aucune ne laisse
   remonter une exception. */

type SessionExpiree = { etat: 'session_expiree' }

/* Les textes sont bornés par publierRealisations (80 / 300) ; ici on ne
   vérifie que la forme, avec une marge pour ne pas dupliquer les règles. */
const saisieZod = z
  .object({
    publicId: z.string().max(300),
    metier: z.string().refine(estMetier),
    titreFr: z.string().max(2000),
    legendeFr: z.string().max(5000),
    titreNl: z.string().max(2000).optional(),
    legendeNl: z.string().max(5000).optional(),
  })
  .strict()
const saisiesZod = z.array(saisieZod).min(1).max(20)

export async function signerEnvoiAction(
  dossier: 'realisations' | 'site',
): Promise<SignatureEnvoi | SessionExpiree | { etat: 'erreur_technique' }> {
  return avecSession(sessionCourante, async () => {
    if (dossier !== 'realisations' && dossier !== 'site') return { etat: 'erreur_technique' as const }
    try {
      return signerEnvoiAdmin(dossier, espaceAdmin(), new Date())
    } catch (e) {
      console.error("La signature de l'envoi a échoué.", e)
      return { etat: 'erreur_technique' as const }
    }
  })
}

export async function publierAction(
  saisies: SaisieRealisation[],
): Promise<ResultatAdmin | SessionExpiree | { etat: 'erreur_technique' }> {
  return avecSession(sessionCourante, async () => {
    const valides = saisiesZod.safeParse(saisies)
    if (!valides.success) return { etat: 'erreur_technique' as const }
    try {
      const r = await publierRealisations(valides.data as SaisieRealisation[], dependancesRealisations())
      /* Le site garde les photos en cache : « photos » le vide tout de suite. */
      if (r.etat === 'ok') updateTag('photos')
      return r
    } catch (e) {
      /* Réessayer est sans risque : les photos ont déjà leur identifiant. */
      console.error('La publication des réalisations a échoué.', e)
      return { etat: 'erreur_technique' as const }
    }
  })
}
