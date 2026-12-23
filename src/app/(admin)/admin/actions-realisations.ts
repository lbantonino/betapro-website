'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'
import { estMetier } from '@/content/metiers'
import { dependancesRealisations } from '@/lib/admin/dependances'
import { espaceAdmin } from '@/lib/admin/espace'
import { avecSession } from '@/lib/admin/garde'
import {
  changerPublication,
  deplacerRealisation,
  mettreALaCorbeille,
  modifierRealisation,
  publierRealisations,
  restaurerRealisation,
  type DependancesRealisations,
  type ModificationRealisation,
  type ResultatAdmin,
  type SaisieRealisation,
} from '@/lib/admin/realisations'
import { sessionCourante } from '@/lib/admin/serveur'
import type { ListeOrdre } from '@/lib/photos/selection'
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
    surRealisations: z.boolean(),
    surService: z.boolean(),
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
    if (!valides.success) {
      /* Seulement où ça coince, jamais le contenu saisi. */
      console.error('Les réalisations à publier sont mal formées :', valides.error.issues.map((i) => i.path.join('.')))
      return { etat: 'erreur_technique' as const }
    }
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

/* Les actions de « Mes réalisations » et de la fiche. Elles partagent la même
   marche : session relue, arguments vérifiés, écriture, puis le site est
   rafraîchi tout de suite. */

/* Le dernier segment d'un identifiant Cloudinary : jamais de « / ». */
const nomZod = z
  .string()
  .min(1)
  .max(200)
  .refine((n) => !n.includes('/'))
const metierZod = z.string().refine(estMetier)
/* La liste où l'on déplace : galerie (filtrée ou non) ou page d'un service. */
const vueZod = z.discriminatedUnion('liste', [
  z.object({ liste: z.literal('galerie'), metier: metierZod.nullable() }).strict(),
  z.object({ liste: z.literal('service'), metier: metierZod }).strict(),
])
const modificationZod = z
  .object({
    metier: metierZod,
    titreFr: z.string().max(2000),
    legendeFr: z.string().max(5000),
    titreNl: z.string().max(2000),
    legendeNl: z.string().max(5000),
    surRealisations: z.boolean(),
    surService: z.boolean(),
  })
  .strict()

type ReponseAction = ResultatAdmin | SessionExpiree | { etat: 'erreur_technique' }

function ecrire(
  verifier: () => boolean,
  faire: (d: DependancesRealisations) => Promise<ResultatAdmin>,
): Promise<ReponseAction> {
  return avecSession(sessionCourante, async (): Promise<ReponseAction> => {
    if (!verifier()) return { etat: 'erreur_technique' }
    try {
      const r = await faire(dependancesRealisations())
      if (r.etat === 'ok') updateTag('photos')
      return r
    } catch (e) {
      console.error("La modification d'une réalisation a échoué.", e)
      return { etat: 'erreur_technique' }
    }
  })
}

export async function modifierAction(nom: string, m: ModificationRealisation): Promise<ReponseAction> {
  const valide = modificationZod.safeParse(m)
  return ecrire(
    () => nomZod.safeParse(nom).success && valide.success,
    (d) => modifierRealisation(nom, valide.data as ModificationRealisation, d),
  )
}

export async function changerPublicationAction(nom: string, publiee: boolean): Promise<ReponseAction> {
  return ecrire(
    () => nomZod.safeParse(nom).success && typeof publiee === 'boolean',
    (d) => changerPublication(nom, publiee, d),
  )
}

export async function deplacerAction(nom: string, sens: -1 | 1, vue: ListeOrdre): Promise<ReponseAction> {
  const valide = vueZod.safeParse(vue)
  return ecrire(
    () => nomZod.safeParse(nom).success && (sens === -1 || sens === 1) && valide.success,
    (d) => deplacerRealisation(nom, sens, valide.data as ListeOrdre, d),
  )
}

export async function corbeilleAction(nom: string): Promise<ReponseAction> {
  return ecrire(
    () => nomZod.safeParse(nom).success,
    (d) => mettreALaCorbeille(nom, d),
  )
}

export async function restaurerAction(nom: string): Promise<ReponseAction> {
  return ecrire(
    () => nomZod.safeParse(nom).success,
    (d) => restaurerRealisation(nom, d),
  )
}
