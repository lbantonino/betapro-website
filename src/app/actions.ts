'use server'

import { espaceAdmin } from '@/lib/admin/espace'
import { limiteur, plafondDuJour } from '@/lib/anti-spam/limiteur'
import { verifierTurnstile } from '@/lib/anti-spam/turnstile'
import { depotDemandes } from '@/lib/demandes/depot'
import { signerPhotosDevis } from '@/lib/demandes/photos'
import { traiterDemandeDevis, traiterDemandeRappel, type Dependances, type Resultat } from '@/lib/demandes/traiter'
import { formDataEnObjet } from '@/lib/demandes/validation'
import { expediteurParDefaut } from '@/lib/emails/envoi'
import { signerEnvoiDevis, urlPhotoDevis } from '@/lib/photos/devis'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { ipClient, secretTurnstile, sel } from '@/lib/requete'
import { stockageParDefaut } from '@/lib/stockage'

/* Les quotas gratuits sont partagés : 300 e-mails par jour chez Brevo, avec
   ceux de la connexion à l'admin, et 25 Go par mois chez Cloudinary, avec les
   images du site. Un abus des formulaires ne doit pas les épuiser. */
const ACCUSES_PAR_JOUR = 40
const ENVOIS_DE_PHOTOS_PAR_JOUR = 20

const magasinLimites = () => stockageParDefaut(espaceAdmin().magasinLimites)
const verifierJeton = (jeton: string, ip: string | null) => verifierTurnstile(jeton, ip, secretTurnstile())

function dependances(): Dependances {
  const limites = magasinLimites()
  return {
    depot: depotDemandes(stockageParDefaut(espaceAdmin().magasinDemandes)),
    expediteur: expediteurParDefaut(),
    limiteur: limiteur(limites, sel()),
    plafondAccuses: plafondDuJour(limites, 'accuses', ACCUSES_PAR_JOUR),
    verifierJeton,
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

export async function signerEnvoiPhotosDevis(idDemande: string, nombre: number, jeton: string): Promise<SignatureEnvoi[]> {
  const limites = magasinLimites()
  return signerPhotosDevis(idDemande, nombre, jeton, await ipClient(), {
    verifierJeton,
    limiteur: limiteur(limites, `${sel()}:photos`),
    plafond: plafondDuJour(limites, 'photos-devis', ENVOIS_DE_PHOTOS_PAR_JOUR),
    maintenant: () => new Date(),
    signer: signerEnvoiDevis,
  })
}
