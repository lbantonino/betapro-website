'use server'

import { limiteur } from '@/lib/anti-spam/limiteur'
import { verifierTurnstile } from '@/lib/anti-spam/turnstile'
import { depotDemandes } from '@/lib/demandes/depot'
import { traiterDemandeDevis, traiterDemandeRappel, type Dependances, type Resultat } from '@/lib/demandes/traiter'
import { formDataEnObjet } from '@/lib/demandes/validation'
import { expediteurParDefaut } from '@/lib/emails/envoi'
import { signerEnvoiDevis, urlPhotoDevis } from '@/lib/photos/devis'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { ipClient, secretTurnstile, sel } from '@/lib/requete'
import { stockageParDefaut } from '@/lib/stockage'

function dependances(): Dependances {
  const secret = secretTurnstile()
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

/* Les signatures des photos d'un devis, une par photo. Elles ont leur propre
   compteur par adresse IP, pour ne pas manger le quota des demandes
   elles-mêmes. */
export async function signerEnvoiPhotosDevis(idDemande: string, nombre: number): Promise<SignatureEnvoi[]> {
  const maintenant = new Date()
  const autorise = await limiteur(stockageParDefaut('limites'), `${sel()}:photos`).autoriser(
    await ipClient(),
    maintenant,
  )
  if (!autorise) throw new Error('trop_de_demandes')
  return signerEnvoiDevis(idDemande, nombre, maintenant)
}
