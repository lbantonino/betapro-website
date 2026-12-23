import type { Session } from './acces'

/* Toute action de l'admin passe par ici : la session est relue côté serveur
   à chaque appel, jamais crue sur parole. Sans session valable (30 jours
   passés, « Déconnecter tous les appareils » ailleurs), rien ne s'exécute et
   l'écran propose de se reconnecter. */
export async function avecSession<R>(
  lire: () => Promise<Session | null>,
  faire: (s: Session) => Promise<R>,
): Promise<R | { etat: 'session_expiree' }> {
  const session = await lire()
  if (!session) return { etat: 'session_expiree' }
  return faire(session)
}
