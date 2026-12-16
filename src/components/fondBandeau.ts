/* Le fond du bandeau du haut : du verre presque invisible, à peine
   assombri (l'utilitaire « verre » de globals.css, rendu liquide par
   useVerreLiquide). Les panneaux qui en sortent gardent le même verre,
   plus dépoli et plus teinté, pour que leurs liens et leurs carrés se
   lisent sur la page. Partagé par l'en-tête (serveur) et ses panneaux
   (navigateur). */
export const FOND_BANDEAU = 'verre [--verre-teinte:rgb(10_8_8/0.15)]'
export const FOND_PANNEAU = 'verre [--verre-flou:16px] [--verre-teinte:rgb(14_12_12/0.4)]'
