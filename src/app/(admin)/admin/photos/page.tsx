import { redirect } from 'next/navigation'

/* Ancienne adresse de « Photos du site » : chaque photo est maintenant sur l'écran de sa page, depuis le menu. */
export default function PagePhotosDuSite() {
  redirect('/admin')
}
