import type { Resultat } from '@/lib/demandes/traiter'

type Action = (precedent: Resultat | null, fd: FormData) => Promise<Resultat>

/* Une action qui ne lève jamais : réseau coupé, site redéployé pendant que
   l'onglet était ouvert… Le visiteur garde sa saisie et voit un message
   avec le téléphone, au lieu de l'écran d'erreur de Next. */
export function actionSure(action: Action): Action {
  return async (precedent, fd) => {
    try {
      return await action(precedent, fd)
    } catch (e) {
      console.error("L'envoi du formulaire a échoué.", e)
      return { etat: 'refuse', raison: 'erreur_technique' }
    }
  }
}
