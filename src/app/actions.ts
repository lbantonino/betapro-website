'use server'

import { headers } from 'next/headers'
import { limiteur } from '@/lib/anti-spam/limiteur'
import { verifierTurnstile } from '@/lib/anti-spam/turnstile'
import { depotDemandes } from '@/lib/demandes/depot'
import { traiterDemandeDevis, traiterDemandeRappel, type Dependances, type Resultat } from '@/lib/demandes/traiter'
import { formDataEnObjet } from '@/lib/demandes/validation'
import { expediteurParDefaut } from '@/lib/emails/envoi'
import { signerEnvoiDevis, urlPhotoDevis } from '@/lib/photos/devis'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { stockageParDefaut } from '@/lib/stockage'

/* La clé secrète de test de Cloudflare valide toujours : elle sert en
   local, tant que les vraies clés Turnstile ne sont pas configurées. */
const TURNSTILE_SECRET_TEST = '1x0000000000000000000000000000000AA'

async function ipClient(): Promise<string | null> {
  const h = await headers()
  return h.get('x-nf-client-connection-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

function sel(): string {
  return process.env.SEL_IP || 'betapro'
}

function dependances(): Dependances {
  const secret = process.env.TURNSTILE_SECRET_KEY || TURNSTILE_SECRET_TEST
  return {
    depot: depotDemandes(stockageParDefaut('demandes')),
    expediteur: expediteurParDefaut(),
    limiteur: limiteur(stockageParDefaut('limites'), sel()),
    verifierJeton: (jeton, ip) => verifierTurnstile(jeton, ip, secret),
    maintenant: () => new Date(),
    emailSalvatore: process.env.EMAIL_SALVATORE ?? '',
    liensPhotos: (ids) => ids.map(urlPhotoDevis),
  }
}

export async function envoyerRappel(_: Resultat | null, fd: FormData): Promise<Resultat> {
  return traiterDemandeRappel(formDataEnObjet(fd, []), await ipClient(), dependances())
}

export async function envoyerDevis(_: Resultat | null, fd: FormData): Promise<Resultat> {
  return traiterDemandeDevis(formDataEnObjet(fd, ['travaux', 'photos']), await ipClient(), dependances())
}

/* Une signature par formulaire de devis, valable pour toutes ses photos.
   Elle a son propre compteur par adresse IP, pour ne pas manger le quota
   des demandes elles-mêmes. */
export async function signerEnvoiPhotosDevis(idDemande: string): Promise<SignatureEnvoi> {
  const maintenant = new Date()
  const autorise = await limiteur(stockageParDefaut('limites'), `${sel()}:photos`).autoriser(
    await ipClient(),
    maintenant,
  )
  if (!autorise) throw new Error('trop_de_demandes')
  return signerEnvoiDevis(idDemande, maintenant)
}
