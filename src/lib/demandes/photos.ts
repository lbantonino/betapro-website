import type { Limiteur, Plafond } from '@/lib/anti-spam/limiteur'
import type { SignatureEnvoi } from '@/lib/photos/types'

export type DependancesPhotos = {
  verifierJeton(jeton: string, ip: string | null): Promise<boolean> // Turnstile
  /** Son propre compteur, pour ne pas manger le quota des demandes elles-mêmes. */
  limiteur: Limiteur
  plafond: Plafond
  maintenant(): Date
  signer(idDemande: string, nombre: number, maintenant: Date): SignatureEnvoi[]
}

/* Les signatures des photos d'un devis, une par photo. Elles passent les
   mêmes barrières qu'une demande (anti-robot, limite par connexion), plus un
   plafond par jour : un robot qui remplirait le compte Cloudinary éteindrait
   toutes les images du site. */
export async function signerPhotosDevis(
  idDemande: string,
  nombre: number,
  jeton: string,
  ip: string | null,
  d: DependancesPhotos,
): Promise<SignatureEnvoi[]> {
  if (!(await d.verifierJeton(jeton, ip))) throw new Error('anti_spam')
  const maintenant = d.maintenant()
  if (!(await d.limiteur.autoriser(ip, maintenant))) throw new Error('trop_de_demandes')
  if (!(await d.plafond.autoriser(maintenant))) {
    console.warn('Plafond du jour atteint pour les photos de devis : les demandes passent encore, sans photo.')
    throw new Error('trop_de_demandes')
  }
  return d.signer(idDemande, nombre, maintenant)
}
