import { unstable_rethrow } from 'next/navigation'

/* Une action qui ne lève jamais : réseau coupé, site redéployé pendant que
   l'écran était ouvert… La personne garde sa saisie et voit un message,
   au lieu de l'écran d'erreur de Next. Même idée que actionSure du site. */
export function actionAdminSure<R extends { etat: string }>(
  action: (precedent: R | null, fd: FormData) => Promise<R>,
): (precedent: R | null, fd: FormData) => Promise<R | { etat: 'erreur_technique' }> {
  return async (precedent, fd) => {
    try {
      return await action(precedent, fd)
    } catch (e) {
      /* La redirection de Next passe par une exception : on la laisse filer. */
      unstable_rethrow(e)
      console.error("L'envoi a échoué.", e)
      return { etat: 'erreur_technique' }
    }
  }
}
