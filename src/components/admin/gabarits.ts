/* Les gabarits partagés des écrans de l'admin. Sans préfixe, le téléphone :
   une colonne de 440 px. Avec lg:, dès 1024 px, l'ordinateur : toute la place
   à droite de la colonne de navigation. */

export const classeEcran = 'mx-auto flex min-h-dvh w-full max-w-[440px] flex-col lg:max-w-[1440px] lg:px-10 lg:pt-11 lg:pb-16 xl:px-14'

/* Un écran qui n'a qu'un message : publication en cours, photo supprimée. */
export const classeMessage = 'lg:mx-auto lg:w-full lg:max-w-[520px] lg:px-0 lg:pt-[14vh]'

/* L'en-tête du téléphone ; sur ordinateur, seulement le retour, au-dessus du titre. */
export const classeEntete =
  'flex h-16 items-center justify-between gap-2 border-b border-bordure pr-3 pl-2 lg:mb-4 lg:h-auto lg:border-0 lg:p-0'
export const classeRetour =
  'flex min-h-11 items-center gap-1.5 px-2 text-base text-texte-2 no-underline hover:text-white lg:-ml-1.5 lg:min-h-8 lg:px-0 lg:text-[15px]'

/* Une carte photo : une ligne sur téléphone ; sur ordinateur, la photo en
   grand et son texte dessous. */
export const classeCartePhoto = 'lg:flex-col lg:items-stretch lg:gap-0 lg:overflow-hidden lg:p-0 lg:hover:border-[#5a5353]'
export const classeTexteCarte = 'lg:gap-1.5 lg:px-4 lg:pt-3.5 lg:pb-4'
