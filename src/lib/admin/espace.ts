/* L'espace dans lequel l'admin travaille. En production (site en ligne),
   il écrit dans les vrais dossiers Cloudinary ; partout ailleurs (local,
   aperçus Netlify), dans un espace d'essai séparé, pour ne jamais toucher
   au vrai site en testant. Les photos par défaut (IMAGES, dans
   betapro/site) servent aux deux espaces. */
export type Espace = {
  nom: 'production' | 'essai'
  dossierRealisations: string
  dossierSite: string
  etiquetteRealisation: string
  magasin: 'admin' | 'admin-essai'
}

/* Par défaut, on écrit « process.env.ESPACE_ADMIN » en toutes lettres :
   Next ne remplace à la construction que cette forme exacte (réglée dans
   next.config.ts). Lire tout l'objet process.env donnerait, sur Netlify,
   une variable absente à l'exécution, et le site resterait en essai. */
export function espaceAdmin(env: Record<string, string | undefined> = { ESPACE_ADMIN: process.env.ESPACE_ADMIN }): Espace {
  /* Seule la valeur exacte « production » ouvre la production. */
  if (env.ESPACE_ADMIN === 'production') {
    return {
      nom: 'production',
      dossierRealisations: 'betapro/realisations',
      dossierSite: 'betapro/site',
      etiquetteRealisation: 'realisation',
      magasin: 'admin',
    }
  }
  return {
    nom: 'essai',
    dossierRealisations: 'essai/betapro/realisations',
    dossierSite: 'essai/betapro/site',
    etiquetteRealisation: 'essai-realisation',
    magasin: 'admin-essai',
  }
}
