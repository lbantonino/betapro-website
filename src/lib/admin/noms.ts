/* Module sans code serveur : l'écran de la liste (navigateur) l'importe. */

export function nomDepuisPublicId(publicId: string): string {
  return publicId.slice(publicId.lastIndexOf('/') + 1)
}
