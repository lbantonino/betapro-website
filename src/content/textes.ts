import type { Langue } from '@/lib/i18n'

type ParMoment = { matin: string; midi: string; 'apres-midi': string; soir: string }

export type CleErreur =
  | 'requis'
  | 'trop_long'
  | 'telephone_invalide'
  | 'email_invalide'
  | 'choix_invalide'
  | 'jour_indisponible'
  | 'trop_de_photos'
  | 'anti_spam'
  | 'trop_de_demandes'

/* Les textes communs à toutes les pages. Chaque page ajoute les siens. */
export type Textes = {
  lienEvitement: string
  menu: {
    navigation: string
    accueil: string
    services: string
    realisations: string
    aPropos: string
    contact: string
    ouvrir: string
    fermer: string
    langue: string
  }
  piedDePage: {
    contact: string
    entreprise: string
    zone: string
    mentions: string
    confidentialite: string
  }
  barreMobile: { libelle: string; appeler: string; rappel: string; whatsapp: string }
  boutons: {
    etreRappele: string
    choisirMoment: string
    parlerProjet: string
    demanderRappel: string
    demanderDevis: string
    voirRealisations: string
    itineraire: string
    appeler: string
    whatsapp: string
    envoi: string
  }
  /** Le nom court du moment, dans une phrase : « le soir », « avond ». */
  moments: ParMoment
  /** Le moment dans la liste du formulaire, avec ses heures. */
  optionsMoments: ParMoment
  travauxAutre: string
  erreurs: Record<CleErreur, string>
}

export const TEXTES: Record<Langue, Textes> = {
  fr: {
    lienEvitement: 'Aller au contenu',
    menu: {
      navigation: 'Menu principal',
      accueil: 'BetaPro, accueil',
      services: 'Services',
      realisations: 'Réalisations',
      aPropos: 'À propos',
      contact: 'Contact',
      ouvrir: 'Ouvrir le menu',
      fermer: 'Fermer le menu',
      langue: 'Langue',
    },
    piedDePage: {
      contact: 'Contact',
      entreprise: 'Entreprise',
      zone: 'Partout en Belgique',
      mentions: 'Mentions légales',
      confidentialite: 'Confidentialité',
    },
    barreMobile: {
      libelle: 'Nous contacter',
      appeler: 'Appeler',
      rappel: 'Être rappelé',
      whatsapp: 'WhatsApp',
    },
    boutons: {
      etreRappele: 'Être rappelé',
      choisirMoment: 'Choisir un moment',
      parlerProjet: 'Parler de mon projet',
      demanderRappel: 'Demander un rappel',
      demanderDevis: 'Demander un devis',
      voirRealisations: 'Voir toutes les réalisations',
      itineraire: 'Itinéraire',
      appeler: 'Appeler',
      whatsapp: 'WhatsApp',
      envoi: 'Envoi…',
    },
    moments: { matin: 'matin', midi: 'midi', 'apres-midi': 'après-midi', soir: 'soir' },
    optionsMoments: {
      matin: 'Le matin, de 8 h à 12 h',
      midi: 'Le midi, de 12 h à 14 h',
      'apres-midi': "L'après-midi, de 14 h à 18 h",
      soir: 'Le soir, de 18 h à 20 h',
    },
    travauxAutre: 'Autre',
    erreurs: {
      requis: 'Ce champ est obligatoire.',
      trop_long: 'Ce texte est trop long.',
      telephone_invalide: 'Ce numéro ne semble pas valide. Exemple : 0470 12 34 56.',
      email_invalide: 'Cette adresse e-mail ne semble pas valide.',
      choix_invalide: 'Choisissez une option dans la liste.',
      jour_indisponible: "Ce jour n'est plus disponible. Choisissez-en un autre.",
      trop_de_photos: '5 photos au maximum.',
      anti_spam: 'La vérification anti-spam a échoué. Réessayez, ou appelez-nous.',
      trop_de_demandes:
        'Trop de demandes envoyées depuis votre connexion. Réessayez dans une heure, ou appelez-nous.',
    },
  },
  nl: {
    lienEvitement: 'Naar de inhoud',
    menu: {
      navigation: 'Hoofdmenu',
      accueil: 'BetaPro, startpagina',
      services: 'Diensten',
      realisations: 'Realisaties',
      aPropos: 'Over ons',
      contact: 'Contact',
      ouvrir: 'Menu openen',
      fermer: 'Menu sluiten',
      langue: 'Taal',
    },
    piedDePage: {
      contact: 'Contact',
      entreprise: 'Bedrijf',
      zone: 'In heel België',
      mentions: 'Wettelijke vermeldingen',
      confidentialite: 'Privacy',
    },
    barreMobile: {
      libelle: 'Contacteer ons',
      appeler: 'Bellen',
      rappel: 'Teruggebeld worden',
      whatsapp: 'WhatsApp',
    },
    boutons: {
      etreRappele: 'Teruggebeld worden',
      choisirMoment: 'Kies een moment',
      parlerProjet: 'Over mijn project praten',
      demanderRappel: 'Terugbellen aanvragen',
      demanderDevis: 'Offerte aanvragen',
      voirRealisations: 'Alle realisaties bekijken',
      itineraire: 'Routebeschrijving',
      appeler: 'Bellen',
      whatsapp: 'WhatsApp',
      envoi: 'Verzenden…',
    },
    moments: { matin: 'voormiddag', midi: 'middag', 'apres-midi': 'namiddag', soir: 'avond' },
    optionsMoments: {
      matin: 'In de voormiddag, van 8 tot 12 uur',
      midi: "'s Middags, van 12 tot 14 uur",
      'apres-midi': 'In de namiddag, van 14 tot 18 uur',
      soir: "'s Avonds, van 18 tot 20 uur",
    },
    travauxAutre: 'Andere',
    erreurs: {
      requis: 'Dit veld is verplicht.',
      trop_long: 'Deze tekst is te lang.',
      telephone_invalide: 'Dit nummer lijkt niet geldig. Voorbeeld: 0470 12 34 56.',
      email_invalide: 'Dit e-mailadres lijkt niet geldig.',
      choix_invalide: 'Kies een optie uit de lijst.',
      jour_indisponible: 'Deze dag is niet meer beschikbaar. Kies een andere dag.',
      trop_de_photos: "Maximaal 5 foto's.",
      anti_spam: 'De antispamcontrole is mislukt. Probeer opnieuw, of bel ons.',
      trop_de_demandes:
        'Te veel aanvragen vanaf uw verbinding. Probeer het over een uur opnieuw, of bel ons.',
    },
  },
}
