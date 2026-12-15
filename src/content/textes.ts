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
  | 'erreur_technique'
  /* Codes du navigateur seulement, jamais renvoyés par le serveur. */
  | 'photo_trop_lourde'
  | 'envoi_photo_echoue'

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
    verification: string
  }
  /** Le nom court du moment, dans une phrase : « le soir », « avond ». */
  moments: ParMoment
  /** Le moment dans la liste du formulaire, avec ses heures. */
  optionsMoments: ParMoment
  travauxAutre: string
  erreurs: Record<CleErreur, string>
  /** Les libellés communs aux formulaires de rappel et de devis. */
  formulaire: {
    nom: string
    telephone: string
    email: string
    placeholderNom: string
    placeholderTelephone: string
    travaux: string
    choisir: string
    message: string
    /** « Vos coordonnées servent uniquement à … », puis le lien. */
    donnees: string
    lienConfidentialite: string
    preferAppeler: string
  }
  rappel: {
    titre: string
    intro: string
    jour: string
    moment: string
    precisions: string
    aideEmail: string
    attente: string
    succesTitre: string
    /** {jour} et {moment} sont remplacés par le choix du client. */
    succes: string
  }
  accueil: {
    titre: string[]
    accroche: string
    blocRouge: string
    ouAppelez: string
    metiersTitre: string
    metiersIntro: string
    tuileRouge: string
    tuileRougeSuite: string
  }
  services: { titre: string; intro: string; voir: string }
  metier: { compris: string; photos: string; questions: string }
  galerie: {
    intro: string
    filtres: string
    tout: string
    agrandir: string
    aucune: string
    voirTout: string
    precedente: string
    suivante: string
    fermer: string
  }
  devis: {
    titre: string
    intro: string
    commune: string
    travaux: string
    description: string
    photos: string
    ajouterPhotos: string
    aidePhotos: string
    retirer: string
    /** {fait} et {total} sont remplacés par le nombre de photos. */
    progression: string
    succesTitre: string
    succes: string
  }
  aPropos: {
    intro: string
    equipeTitre: string
    /** {annees} est remplacé par le nombre d'années de métier. */
    equipe: string[]
    etapesTitre: string
    etapes: { titre: string; texte: string }[]
    zoneTitre: string
    zone: string
  }
  contact: {
    intro: string
    coordonnees: string
    telephone: string
    email: string
    adresse: string
    horaires: string
    numeroEntreprise: string
  }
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
      verification: 'Vérification…',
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
      erreur_technique: "Un problème technique a empêché l'envoi. Réessayez dans un instant, ou appelez-nous.",
      photo_trop_lourde: 'Une photo dépasse 10 Mo. Choisissez une image plus légère.',
      envoi_photo_echoue: "L'envoi d'une photo a échoué. Réessayez ou envoyez la demande sans photo.",
    },
    formulaire: {
      nom: 'Nom',
      telephone: 'Téléphone',
      email: 'E-mail',
      placeholderNom: 'Votre nom',
      placeholderTelephone: '04xx xx xx xx',
      travaux: 'Type de travaux',
      choisir: 'Choisir…',
      message: 'Message',
      donnees: 'Vos coordonnées servent uniquement à répondre à votre demande. Voir notre',
      lienConfidentialite: 'politique de confidentialité',
      preferAppeler: 'Vous préférez appeler ?',
    },
    rappel: {
      titre: 'Être rappelé',
      intro:
        "Indiquez quand vous êtes joignable. Salvatore vous appelle à ce moment-là, ou vous confirme l'heure exacte.",
      jour: 'Jour',
      moment: 'Moment',
      precisions: 'Ajouter des précisions (facultatif)',
      aideEmail: "Pour recevoir l'heure du rappel.",
      attente: 'Chargement…',
      succesTitre: 'Demande envoyée',
      succes:
        "Salvatore a bien reçu votre demande. Il vous rappelle {jour}, {moment}, ou vous confirme l'heure exacte.",
    },
    accueil: {
      titre: ['Bâtir.', 'Rénover.', 'Finir.'],
      accroche: 'Construction et rénovation partout en Belgique. Tous les métiers du bâtiment, une seule équipe.',
      blocRouge: 'Un projet ? Salvatore vous rappelle.',
      ouAppelez: 'ou appelez le',
      metiersTitre: 'Tous les corps de métier',
      metiersIntro: 'Un seul devis, une seule équipe, un seul numéro. BetaPro coordonne chaque étape de votre chantier.',
      tuileRouge: 'Votre chantier mélange plusieurs métiers ?',
      tuileRougeSuite: "C'est notre quotidien.",
    },
    services: {
      titre: 'Nos services',
      intro:
        'Tous les corps de métier du bâtiment, des fondations à la finition. Une seule équipe coordonne votre chantier, partout en Belgique.',
      voir: 'Voir le détail',
    },
    metier: {
      compris: 'Ce qui est compris',
      photos: 'Nos chantiers',
      questions: 'Questions fréquentes',
    },
    galerie: {
      intro: 'Quelques chantiers menés par BetaPro, du gros œuvre à la finition.',
      filtres: 'Filtrer par métier',
      tout: 'Tout',
      agrandir: 'Agrandir',
      aucune: "Pas encore de photo pour ce métier. Les chantiers arrivent au fil des travaux.",
      voirTout: 'Voir toutes les réalisations',
      precedente: 'Précédente',
      suivante: 'Suivante',
      fermer: 'Fermer',
    },
    devis: {
      titre: 'Demander un devis',
      intro:
        'Décrivez votre projet et ajoutez quelques photos si vous en avez. Salvatore vous recontacte pour en parler et fixer une visite.',
      commune: 'Commune du chantier',
      travaux: 'Types de travaux',
      description: 'Description du projet',
      photos: 'Photos (facultatif)',
      ajouterPhotos: 'Ajouter des photos',
      aidePhotos: "Jusqu'à 5 photos de 10 Mo chacune au maximum : JPEG, PNG, WebP ou HEIC.",
      retirer: 'Retirer',
      progression: 'Envoi des photos : {fait} sur {total}',
      succesTitre: 'Demande de devis envoyée',
      succes: 'Salvatore a bien reçu votre demande. Il vous recontacte pour en parler et fixer une visite.',
    },
    aPropos: {
      intro: "Une entreprise générale du bâtiment, dirigée par Salvatore depuis Dilbeek.",
      equipeTitre: 'Salvatore et son équipe',
      equipe: [
        "Salvatore dirige BetaPro avec {annees} ans de métier. Avec son équipe, il prend en charge les chantiers de construction et de rénovation, du gros œuvre à la finition.",
        "Vous gardez le même interlocuteur du premier appel à la réception des travaux : c'est lui qui vous rappelle, visite le chantier et suit chaque étape.",
      ],
      etapesTitre: 'Comment se passe un chantier',
      etapes: [
        { titre: 'On vous rappelle', texte: 'Vous choisissez le jour et le moment. Salvatore vous appelle pour comprendre votre projet.' },
        { titre: 'Visite et devis', texte: 'Il passe voir les lieux, prend les mesures et vous remet un devis détaillé.' },
        { titre: 'Le chantier', texte: "Une seule équipe coordonne tous les métiers, dans l'ordre où ils doivent intervenir." },
        { titre: 'La réception', texte: 'Vous faites le tour des travaux avec Salvatore avant la réception.' },
      ],
      zoneTitre: 'Partout en Belgique, depuis Dilbeek',
      zone: "BetaPro intervient dans tout le pays. Indiquez la commune du chantier quand vous demandez un rappel ou un devis.",
    },
    contact: {
      intro: 'Choisissez quand Salvatore vous rappelle, ou décrivez votre projet pour recevoir un devis.',
      coordonnees: 'Nos coordonnées',
      telephone: 'Téléphone',
      email: 'E-mail',
      adresse: 'Adresse',
      horaires: 'Horaires',
      numeroEntreprise: "Numéro d'entreprise",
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
      verification: 'Controle…',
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
      erreur_technique: 'Door een technisch probleem kon uw aanvraag niet worden verzonden. Probeer het straks opnieuw, of bel ons.',
      photo_trop_lourde: 'Een foto is groter dan 10 MB. Kies een lichtere afbeelding.',
      envoi_photo_echoue: 'Het verzenden van een foto is mislukt. Probeer opnieuw of verstuur de aanvraag zonder foto.',
    },
    formulaire: {
      nom: 'Naam',
      telephone: 'Telefoon',
      email: 'E-mail',
      placeholderNom: 'Uw naam',
      placeholderTelephone: '04xx xx xx xx',
      travaux: 'Soort werken',
      choisir: 'Kies…',
      message: 'Bericht',
      donnees: 'Uw gegevens dienen enkel om uw aanvraag te beantwoorden. Zie ons',
      lienConfidentialite: 'privacybeleid',
      preferAppeler: 'Belt u liever?',
    },
    rappel: {
      titre: 'Teruggebeld worden',
      intro:
        'Laat weten wanneer u bereikbaar bent. Salvatore belt u op dat moment, of bevestigt u het exacte uur.',
      jour: 'Dag',
      moment: 'Moment',
      precisions: 'Details toevoegen (optioneel)',
      aideEmail: 'Om het uur van het terugbellen te ontvangen.',
      attente: 'Laden…',
      succesTitre: 'Aanvraag verzonden',
      succes:
        'Salvatore heeft uw aanvraag goed ontvangen. Hij belt u terug op {jour}, {moment}, of bevestigt u het exacte uur.',
    },
    accueil: {
      titre: ['Bouwen.', 'Renoveren.', 'Afwerken.'],
      accroche: 'Bouw en renovatie in heel België. Alle bouwvakken, één ploeg.',
      blocRouge: 'Een project? Salvatore belt u terug.',
      ouAppelez: 'of bel',
      metiersTitre: 'Alle bouwvakken',
      metiersIntro: 'Eén offerte, één ploeg, één nummer. BetaPro coördineert elke stap van uw werf.',
      tuileRouge: 'Combineert uw werf meerdere vakken?',
      tuileRougeSuite: 'Dat is ons dagelijks werk.',
    },
    services: {
      titre: 'Onze diensten',
      intro:
        'Alle bouwvakken, van fundering tot afwerking. Eén ploeg coördineert uw werf, overal in België.',
      voir: 'Meer details',
    },
    metier: {
      compris: 'Wat inbegrepen is',
      photos: 'Onze werven',
      questions: 'Veelgestelde vragen',
    },
    galerie: {
      intro: 'Enkele werven van BetaPro, van ruwbouw tot afwerking.',
      filtres: 'Filteren op vakgebied',
      tout: 'Alles',
      agrandir: 'Vergroten',
      aucune: 'Nog geen foto voor dit vakgebied. De werven volgen naarmate de werken vorderen.',
      voirTout: 'Alle realisaties bekijken',
      precedente: 'Vorige',
      suivante: 'Volgende',
      fermer: 'Sluiten',
    },
    devis: {
      titre: 'Offerte aanvragen',
      intro:
        "Beschrijf uw project en voeg enkele foto's toe als u die hebt. Salvatore neemt contact met u op om het te bespreken en een bezoek te plannen.",
      commune: 'Gemeente van de werf',
      travaux: 'Soort werken',
      description: 'Beschrijving van het project',
      photos: "Foto's (optioneel)",
      ajouterPhotos: "Foto's toevoegen",
      aidePhotos: "Maximaal 5 foto's van elk hoogstens 10 MB: JPEG, PNG, WebP of HEIC.",
      retirer: 'Verwijderen',
      progression: "Foto's verzenden: {fait} van {total}",
      succesTitre: 'Offerteaanvraag verzonden',
      succes: 'Salvatore heeft uw aanvraag goed ontvangen. Hij neemt contact met u op om ze te bespreken en een bezoek te plannen.',
    },
    aPropos: {
      intro: 'Een algemene bouwonderneming, geleid door Salvatore vanuit Dilbeek.',
      equipeTitre: 'Salvatore en zijn ploeg',
      equipe: [
        'Salvatore leidt BetaPro met {annees} jaar ervaring. Met zijn ploeg neemt hij bouw- en renovatiewerven op zich, van ruwbouw tot afwerking.',
        'U houdt dezelfde contactpersoon van het eerste telefoontje tot de oplevering: hij belt u terug, bezoekt de werf en volgt elke stap op.',
      ],
      etapesTitre: 'Zo verloopt een werf',
      etapes: [
        { titre: 'Wij bellen u terug', texte: 'U kiest de dag en het moment. Salvatore belt u om uw project te begrijpen.' },
        { titre: 'Bezoek en offerte', texte: 'Hij komt ter plaatse, neemt de maten en bezorgt u een gedetailleerde offerte.' },
        { titre: 'De werf', texte: 'Eén ploeg coördineert alle vakken, in de volgorde waarin ze moeten tussenkomen.' },
        { titre: 'De oplevering', texte: 'U overloopt de werken samen met Salvatore vóór de oplevering.' },
      ],
      zoneTitre: 'Overal in België, vanuit Dilbeek',
      zone: 'BetaPro werkt in het hele land. Vermeld de gemeente van de werf wanneer u een terugbelverzoek of een offerte aanvraagt.',
    },
    contact: {
      intro: 'Kies wanneer Salvatore u terugbelt, of beschrijf uw project om een offerte te krijgen.',
      coordonnees: 'Onze gegevens',
      telephone: 'Telefoon',
      email: 'E-mail',
      adresse: 'Adres',
      horaires: 'Openingsuren',
      numeroEntreprise: 'Ondernemingsnummer',
    },
  },
}
