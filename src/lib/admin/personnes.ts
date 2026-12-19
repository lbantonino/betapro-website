/* Les personnes autorisées à entrer dans l'admin : le client et le
   développeur, lus dans les variables d'environnement. */
export type Role = 'client' | 'developpeur'
export type Personne = { email: string; prenom: string; role: Role }

/* Les adresses se comparent en minuscules, sans espaces autour : une
   adresse tapée à la main (autocorrection du téléphone) est reconnue. */
export function normaliserEmail(s: string): string {
  return s.trim().toLowerCase()
}

export function personnesAutorisees(env: Record<string, string | undefined> = process.env): Personne[] {
  const candidates: { email?: string; prenom?: string; role: Role }[] = [
    { email: env.ADMIN_CLIENT_EMAIL, prenom: env.ADMIN_CLIENT_PRENOM, role: 'client' },
    { email: env.ADMIN_DEV_EMAIL, prenom: env.ADMIN_DEV_PRENOM, role: 'developpeur' },
  ]
  const personnes: Personne[] = []
  for (const { email, prenom, role } of candidates) {
    const adresse = normaliserEmail(email ?? '')
    const nom = (prenom ?? '').trim()
    /* Sans adresse ou sans prénom, la personne est ignorée. */
    if (adresse && nom) personnes.push({ email: adresse, prenom: nom, role })
  }
  return personnes
}

export function trouverPersonne(email: string, personnes: Personne[]): Personne | null {
  const adresse = normaliserEmail(email)
  return personnes.find((p) => p.email === adresse) ?? null
}
