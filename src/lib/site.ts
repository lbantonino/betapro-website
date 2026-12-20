/** L'adresse publique du site, sans barre finale. */
export function urlSite(): string {
  return (process.env.SITE_URL || process.env.URL || 'http://localhost:3000').replace(/\/$/, '')
}

/* L'adresse des liens de l'admin (connexion, « Déconnecter tous les
   appareils »), calculée par next.config.ts pendant la construction. À
   l'exécution, Netlify ne donne que URL, l'adresse principale : sur un
   aperçu, les liens mèneraient à la production, qui ne connaît pas le jeton
   rangé dans l'espace d'essai. Production : SITE_URL, sinon URL ; aperçu ou
   branche : DEPLOY_PRIME_URL, l'adresse de ce déploiement ; hors Netlify :
   vide, urlAdmin() prend alors urlSite(). Jamais l'en-tête Host. */
export function adresseAdminDeConstruction(env: Record<string, string | undefined>): string {
  if (env.CONTEXT === 'production') return env.SITE_URL || env.URL || ''
  if (env.CONTEXT) return env.DEPLOY_PRIME_URL || ''
  return ''
}

/** L'adresse de base des liens de l'admin, sans barre finale. */
export function urlAdmin(): string {
  /* « process.env.URL_ADMIN » en toutes lettres : Next ne remplace à la
     construction que cette forme exacte (bloc env de next.config.ts). */
  return (process.env.URL_ADMIN || urlSite()).replace(/\/$/, '')
}
