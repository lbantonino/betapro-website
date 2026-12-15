import { z } from 'zod'
import { METIERS } from '@/content/metiers'
import { MOMENTS } from '@/lib/rappel/config'
import { normaliserTelephone } from '@/lib/telephone'
import type { CodeErreur, DemandeDevis, DemandeRappel, TravauxId, Validation } from './types'

export const MAX_PHOTOS = 5

const TRAVAUX: [TravauxId, ...TravauxId[]] = ['autre', ...METIERS.map((m) => m.id)]
const MOMENTS_IDS = MOMENTS.map((m) => m.id) as [DemandeRappel['moment'], ...DemandeRappel['moment'][]]

/* Chaque règle porte directement son code d'erreur : le formulaire le
   traduit dans la langue du visiteur. */
const vide = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '')

const obligatoire = (max: number) =>
  z.preprocess(
    (v) => v ?? '',
    z.string({ error: 'requis' }).trim().min(1, { error: 'requis' }).max(max, { error: 'trop_long' }),
  )

const facultatif = (max: number) =>
  z.preprocess(
    (v) => (vide(v) ? undefined : v),
    z.string({ error: 'trop_long' }).trim().max(max, { error: 'trop_long' }).optional(),
  )

const email = z
  .string({ error: 'email_invalide' })
  .trim()
  .max(254, { error: 'trop_long' })
  .regex(z.regexes.email, { error: 'email_invalide' })

const telephone = z.preprocess(
  (v) => v ?? '',
  z
    .string({ error: 'requis' })
    .trim()
    .min(1, { error: 'requis' })
    .transform((saisie, ctx) => {
      const numero = normaliserTelephone(saisie)
      if (!numero) {
        ctx.addIssue({ code: 'custom', message: 'telephone_invalide' })
        return z.NEVER
      }
      return numero
    }),
)

const commun = {
  id: z.uuid({ error: 'choix_invalide' }),
  langue: z.enum(['fr', 'nl'], { error: 'choix_invalide' }),
  nom: obligatoire(80),
  telephone,
}

const schemaRappel = z.object({
  ...commun,
  email: z.preprocess((v) => (vide(v) ? undefined : v), email.optional()),
  jour: z.preprocess(
    (v) => v ?? '',
    z
      .string({ error: 'choix_invalide' })
      .min(1, { error: 'requis' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'choix_invalide' }),
  ),
  moment: z.enum(MOMENTS_IDS, { error: 'choix_invalide' }),
  travaux: z.preprocess((v) => (vide(v) ? undefined : v), z.enum(TRAVAUX, { error: 'choix_invalide' }).optional()),
  message: facultatif(1000),
})

const schemaDevis = z
  .object({
    ...commun,
    email: z.preprocess((v) => v ?? '', z.string({ error: 'requis' }).trim().min(1, { error: 'requis' }).pipe(email)),
    commune: obligatoire(80),
    travaux: z.preprocess(
      (v) => (Array.isArray(v) ? v : vide(v) ? [] : [v]),
      z.array(z.enum(TRAVAUX, { error: 'choix_invalide' })).min(1, { error: 'requis' }),
    ),
    description: obligatoire(3000),
    photos: z.preprocess(
      (v) => (Array.isArray(v) ? v : vide(v) ? [] : [v]),
      z.array(z.string({ error: 'choix_invalide' })).max(MAX_PHOTOS, { error: 'trop_de_photos' }),
    ),
  })
  .superRefine((d, ctx) => {
    /* Une photo jointe vient forcément du dossier de cette demande. */
    const prefixe = `betapro/demandes/${d.id}/`
    const etrangere = d.photos.some((p) => !p.startsWith(prefixe) || !/^[\w-]+$/.test(p.slice(prefixe.length)))
    if (etrangere) ctx.addIssue({ code: 'custom', path: ['photos'], message: 'choix_invalide' })
  })

function valider<T>(schema: z.ZodType<T>, entree: Record<string, unknown>): Validation<T> {
  const r = schema.safeParse(entree)
  if (r.success) return { ok: true, donnees: r.data }
  const erreurs: Record<string, CodeErreur> = {}
  for (const issue of r.error.issues) {
    const champ = String(issue.path[0] ?? 'formulaire')
    if (!(champ in erreurs)) erreurs[champ] = issue.message as CodeErreur
  }
  return { ok: false, erreurs }
}

export function validerRappel(
  entree: Record<string, unknown>,
): Validation<Omit<DemandeRappel, 'type' | 'recueLe' | 'statut'>> {
  const r = valider(schemaRappel, entree)
  /* Les précisions facultatives restent présentes, vides si non remplies. */
  if (r.ok) r.donnees = { email: undefined, travaux: undefined, message: undefined, ...r.donnees }
  return r
}

export function validerDevis(
  entree: Record<string, unknown>,
): Validation<Omit<DemandeDevis, 'type' | 'recueLe' | 'statut'>> {
  return valider(schemaDevis, entree)
}

/** Les champs texte d'un FormData ; ceux de `multiples` deviennent des listes. */
export function formDataEnObjet(fd: FormData, multiples: string[]): Record<string, unknown> {
  const objet: Record<string, unknown> = Object.fromEntries(multiples.map((cle) => [cle, [] as string[]]))
  for (const [cle, valeur] of fd.entries()) {
    if (typeof valeur !== 'string') continue
    if (multiples.includes(cle)) (objet[cle] as string[]).push(valeur)
    else objet[cle] = valeur
  }
  return objet
}
