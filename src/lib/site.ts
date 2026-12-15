/** L'adresse publique du site, sans barre finale. */
export function urlSite(): string {
  return (process.env.SITE_URL || process.env.URL || 'http://localhost:3000').replace(/\/$/, '')
}
