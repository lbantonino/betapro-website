/* L'espace dans lequel le site travaille. En production (site en ligne),
   il écrit dans les vrais dossiers Cloudinary et les vrais magasins ; partout
   ailleurs (local, aperçus Netlify), dans un espace d'essai séparé, pour ne
   jamais toucher au vrai site ni aux vraies demandes en testant. Les photos
   par défaut (IMAGES, dans betapro/site) servent aux deux espaces. */
export type Espace = {
  nom: 'production' | 'essai'
  dossierRealisations: string
  dossierSite: string
  etiquetteRealisation: string
  magasin: 'admin' | 'admin-essai'
  magasinDemandes: 'demandes' | 'demandes-essai'
  magasinLimites: 'limites' | 'limites-essai'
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
      magasinDemandes: 'demandes',
      magasinLimites: 'limites',
    }
  }
  return {
    nom: 'essai',
    dossierRealisations: 'essai/betapro/realisations',
    dossierSite: 'essai/betapro/site',
    etiquetteRealisation: 'essai-realisation',
    magasin: 'admin-essai',
    magasinDemandes: 'demandes-essai',
    magasinLimites: 'limites-essai',
  }
}
