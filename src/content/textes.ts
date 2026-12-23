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
    /** Le lien « Accueil » du menu (le logo garde son nom complet). */
    lienAccueil: string
    /** Le bouton qui ouvre la liste des métiers sous « Services ». */
    afficherServices: string
    realisations: string
    contact: string
    ouvrir: string
    fermer: string
    langue: string
    /** Au-dessus de la rangée des métiers du menu ☰, sur téléphone. */
    metiers: string
    /** L'invitation à faire défiler cette rangée du doigt. */
    glisser: string
  }
  piedDePage: {
    navigation: string
    contact: string
    entreprise: string
    zone: string
    mentions: string
    confidentialite: string
  }
  barreMobile: { libelle: string; appeler: string; rappel: string; whatsapp: string }
  boutons: {
    etreRappele: string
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
    /** Les deux groupes du formulaire : le moment, puis la personne. */
    quand: string
    qui: string
    etapesTitre: string
    etapes: { titre: string; texte: string }[]
  }
  accueil: {
    titre: string[]
    /** Deux phrases, une par ligne. */
    accroche: string[]
    ouAppelez: string
    metiersTitre: string
    metiersIntro: string
    tuileRouge: string
    tuileRougeSuite: string
    /** Les trois façons de faire appel à BetaPro, sous les métiers. */
    projets: {
      construire: { titre: string; texte: string; lien: string }
      renover: { titre: string; texte: string; lien: string }
      unService: { titre: string; texte: string; lien: string }
    }
    /** Les questions fréquentes, sur l'accueil seulement. */
    questions: { titre: string; liste: { question: string; reponse: string }[] }
  }
  services: { titre: string; intro: string; voir: string }
  /** Le 9e élément, après les 8 métiers : un travail hors liste, vers la demande de devis. */
  autreProjet: { titre: string; texte: string; lien: string }
  /** realisationsEn : suivi du nom du métier en minuscules, « Nos réalisations en toiture ». */
  metier: { service: string; compris: string; realisationsEn: string }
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
    /** Les trois parties du formulaire, dans l'ordre. */
    parties: string[]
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
      lienAccueil: 'Accueil',
      afficherServices: 'Afficher les services',
      realisations: 'Réalisations',
      contact: 'Contact',
      ouvrir: 'Ouvrir le menu',
      fermer: 'Fermer le menu',
      langue: 'Langue',
      metiers: 'Nos 8 métiers',
      glisser: 'Glissez',
    },
    piedDePage: {
      navigation: 'Navigation',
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
        "Indiquez quand vous êtes joignable. BetaPro vous appelle à ce moment-là, ou vous confirme l'heure exacte.",
      jour: 'Jour',
      moment: 'Moment',
      precisions: 'Ajouter des précisions (facultatif)',
      aideEmail: "Pour recevoir l'heure du rappel.",
      attente: 'Chargement…',
      succesTitre: 'Demande envoyée',
      succes:
        "BetaPro a bien reçu votre demande. Nous vous rappelons {jour}, {moment}, ou vous confirmons l'heure exacte.",
      quand: 'Quand vous rappeler',
      qui: 'Vos coordonnées',
      etapesTitre: 'Comment se passe un chantier',
      etapes: [
        { titre: 'On vous rappelle', texte: 'Au jour et au moment choisis, pour comprendre votre projet.' },
        { titre: 'Visite et devis', texte: 'Nous voyons les lieux, prenons les mesures et remettons un devis détaillé.' },
        { titre: 'Le chantier', texte: "Une seule équipe coordonne tous les métiers, dans l'ordre." },
        { titre: 'La réception', texte: 'Vous faites le tour des travaux avec nous avant la réception.' },
      ],
    },
    accueil: {
      titre: ['Bâtir.', 'Rénover.', 'Finir.'],
      accroche: ['Construction et rénovation partout en Belgique.', 'Tous les métiers du bâtiment, une seule équipe.'],
      ouAppelez: 'ou appelez le',
      metiersTitre: 'Tous les corps de métier',
      metiersIntro: 'Un seul devis, une seule équipe, un seul numéro. BetaPro coordonne chaque étape de votre chantier.',
      tuileRouge: 'Votre chantier mélange plusieurs métiers ?',
      tuileRougeSuite: "C'est notre quotidien.",
      projets: {
        construire: {
          titre: 'Construire',
          texte:
            'Une maison, une extension, une annexe : nous la bâtissons de A à Z, des fondations et de la maçonnerie jusqu’à la toiture et aux finitions.',
          lien: 'Voir la construction neuve',
        },
        renover: {
          titre: 'Tout rénover',
          texte:
            'Vous rénovez une maison entière ? Nous enchaînons tous les métiers dans le bon ordre, sans temps mort entre les équipes. Clé sur porte.',
          lien: 'Voir la rénovation complète',
        },
        unService: {
          titre: 'Un seul service',
          texte:
            'Vous avez seulement besoin d’un électricien, d’un plombier ou d’un carreleur ? Faites appel à BetaPro pour un seul métier.',
          lien: 'Voir tous les services',
        },
      },
      questions: {
        titre: "Questions fréquentes",
        liste: [
          {
            question: "Pouvez-vous intervenir pour un seul métier ?",
            reponse: "Oui. Un électricien, un plombier, un carreleur : vous pouvez faire appel à BetaPro pour un seul métier, comme pour tout un chantier.",
          },
          {
            question: "Pourquoi confier tout le chantier à une seule entreprise ?",
            reponse: "Vous n'avez qu'un interlocuteur, les métiers sont coordonnés, et personne n'attend qu'un autre corps de métier ait fini.",
          },
          {
            question: "Dans quel ordre se font les travaux ?",
            reponse: "En général : démolition, gros œuvre, toiture, techniques (électricité, plomberie, chauffage), isolation et plafonnage, puis carrelage, peinture et finitions.",
          },
          {
            question: "Travaillez-vous avec mon architecte ?",
            reponse: "Oui. En Belgique, une construction neuve demande un architecte : BetaPro réalise les travaux à partir de ses plans.",
          },
          {
            question: "Faut-il un permis pour une extension ?",
            reponse: "Le plus souvent, oui. Les règles changent d'une commune et d'une région à l'autre : nous regardons votre situation lors de la visite.",
          },
        ],
      },
    },
    services: {
      titre: 'Nos services',
      intro:
        'Tous les corps de métier du bâtiment, des fondations à la finition. Une seule équipe coordonne votre chantier, partout en Belgique.',
      voir: 'Voir le détail',
    },
    autreProjet: {
      titre: 'Un autre projet\u00a0?',
      texte:
        "Un travail qui n'est pas dans la liste, une petite réparation, ou vous ne savez pas quel métier il faut ? Décrivez-le : BetaPro vous dit qui s'en charge.",
      lien: 'Décrire mon projet',
    },
    metier: {
      service: 'Le service',
      compris: 'Ce qui est compris',
      realisationsEn: 'Nos réalisations en',
    },
    galerie: {
      intro: 'Quelques chantiers menés par BetaPro, du gros œuvre à la finition.',
      filtres: 'Filtrer par métier',
      tout: 'Tout',
      agrandir: 'Agrandir',
      aucune: "Pas encore de photo pour ce métier. Les chantiers arrivent au fil des travaux.",
      voirTout: 'Voir toutes les réalisations',
      precedente: 'Photo précédente',
      suivante: 'Photo suivante',
      fermer: 'Fermer',
    },
    devis: {
      titre: 'Demander un devis',
      intro:
        'Décrivez votre projet et ajoutez quelques photos si vous en avez. BetaPro vous recontacte pour en parler et fixer une visite.',
      commune: 'Commune du chantier',
      travaux: 'Types de travaux',
      description: 'Description du projet',
      photos: 'Photos (facultatif)',
      ajouterPhotos: 'Ajouter des photos',
      aidePhotos: "Jusqu'à 5 photos de 10 Mo chacune au maximum : JPEG, PNG, WebP ou HEIC.",
      retirer: 'Retirer',
      progression: 'Envoi des photos : {fait} sur {total}',
      succesTitre: 'Demande de devis envoyée',
      succes: 'BetaPro a bien reçu votre demande. Nous vous recontactons pour en parler et fixer une visite.',
      parties: ['Vos coordonnées', 'Votre projet', 'Vos photos'],
    },
    contact: {
      intro: 'Choisissez quand BetaPro vous rappelle, ou décrivez votre projet pour recevoir un devis.',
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
      lienAccueil: 'Home',
      afficherServices: 'Diensten tonen',
      realisations: 'Realisaties',
      contact: 'Contact',
      ouvrir: 'Menu openen',
      fermer: 'Menu sluiten',
      langue: 'Taal',
      metiers: 'Onze 8 vakgebieden',
      glisser: 'Swipe',
    },
    piedDePage: {
      navigation: 'Navigatie',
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
        'Laat weten wanneer u bereikbaar bent. BetaPro belt u op dat moment, of bevestigt u het exacte uur.',
      jour: 'Dag',
      moment: 'Moment',
      precisions: 'Details toevoegen (optioneel)',
      aideEmail: 'Om het uur van het terugbellen te ontvangen.',
      attente: 'Laden…',
      succesTitre: 'Aanvraag verzonden',
      succes:
        'BetaPro heeft uw aanvraag goed ontvangen. Wij bellen u terug op {jour}, {moment}, of bevestigen u het exacte uur.',
      quand: 'Wanneer terugbellen',
      qui: 'Uw gegevens',
      etapesTitre: 'Zo verloopt een werf',
      etapes: [
        { titre: 'Wij bellen u terug', texte: 'Op de gekozen dag en het gekozen moment, om uw project te begrijpen.' },
        { titre: 'Bezoek en offerte', texte: 'Wij bekijken de ruimte, nemen de maten en bezorgen een gedetailleerde offerte.' },
        { titre: 'De werf', texte: 'Eén ploeg coördineert alle vakken, in de juiste volgorde.' },
        { titre: 'De oplevering', texte: 'U overloopt de werken samen met ons vóór de oplevering.' },
      ],
    },
    accueil: {
      titre: ['Bouwen.', 'Renoveren.', 'Afwerken.'],
      accroche: ['Bouw en renovatie in heel België.', 'Alle bouwvakken, één ploeg.'],
      ouAppelez: 'of bel',
      metiersTitre: 'Alle bouwvakken',
      metiersIntro: 'Eén offerte, één ploeg, één nummer. BetaPro coördineert elke stap van uw werf.',
      tuileRouge: 'Combineert uw werf meerdere vakken?',
      tuileRougeSuite: 'Dat is ons dagelijks werk.',
      projets: {
        construire: {
          titre: 'Bouwen',
          texte:
            'Een woning, een uitbreiding, een bijgebouw: wij bouwen van A tot Z, van fundering en metselwerk tot dak en afwerking.',
          lien: 'Nieuwbouw bekijken',
        },
        renover: {
          titre: 'Alles renoveren',
          texte:
            'Renoveert u een volledige woning? Wij laten alle vakken in de juiste volgorde op elkaar volgen, zonder wachttijd tussen de ploegen. Sleutel op de deur.',
          lien: 'Totaalrenovatie bekijken',
        },
        unService: {
          titre: 'Eén dienst',
          texte:
            'Hebt u enkel een elektricien, een loodgieter of een tegelzetter nodig? Doe voor één vak een beroep op BetaPro.',
          lien: 'Alle diensten bekijken',
        },
      },
      questions: {
        titre: "Veelgestelde vragen",
        liste: [
          {
            question: "Kunt u voor één vak alleen komen?",
            reponse: "Ja. Een elektricien, een loodgieter, een tegelzetter: u kunt BetaPro inschakelen voor één vak, net als voor een volledige werf.",
          },
          {
            question: "Waarom de hele werf aan één bedrijf toevertrouwen?",
            reponse: "U hebt één aanspreekpunt, de vakken zijn op elkaar afgestemd, en niemand wacht tot een ander vak klaar is.",
          },
          {
            question: "In welke volgorde gebeuren de werken?",
            reponse: "Meestal: afbraak, ruwbouw, dak, technieken (elektriciteit, sanitair, verwarming), isolatie en pleisterwerk, daarna tegelwerk, schilderwerk en afwerking.",
          },
          {
            question: "Werkt u samen met mijn architect?",
            reponse: "Ja. In België is voor nieuwbouw een architect nodig: BetaPro voert de werken uit op basis van zijn plannen.",
          },
          {
            question: "Is er een vergunning nodig voor een uitbreiding?",
            reponse: "Meestal wel. De regels verschillen per gemeente en per gewest: we bekijken uw situatie tijdens het bezoek.",
          },
        ],
      },
    },
    services: {
      titre: 'Onze diensten',
      intro:
        'Alle bouwvakken, van fundering tot afwerking. Eén ploeg coördineert uw werf, overal in België.',
      voir: 'Meer details',
    },
    autreProjet: {
      titre: 'Een ander project?',
      texte:
        'Een klus die niet in de lijst staat, een kleine herstelling, of u weet niet welk vak u nodig hebt? Beschrijf het: BetaPro zegt u wie het oppakt.',
      lien: 'Mijn project beschrijven',
    },
    metier: {
      service: 'De dienst',
      compris: 'Wat inbegrepen is',
      realisationsEn: 'Onze realisaties in',
    },
    galerie: {
      intro: 'Enkele werven van BetaPro, van ruwbouw tot afwerking.',
      filtres: 'Filteren op vakgebied',
      tout: 'Alles',
      agrandir: 'Vergroten',
      aucune: 'Nog geen foto voor dit vakgebied. De werven volgen naarmate de werken vorderen.',
      voirTout: 'Alle realisaties bekijken',
      precedente: 'Vorige foto',
      suivante: 'Volgende foto',
      fermer: 'Sluiten',
    },
    devis: {
      titre: 'Offerte aanvragen',
      intro:
        "Beschrijf uw project en voeg enkele foto's toe als u die hebt. BetaPro neemt contact met u op om het te bespreken en een bezoek te plannen.",
      commune: 'Gemeente van de werf',
      travaux: 'Soort werken',
      description: 'Beschrijving van het project',
      photos: "Foto's (optioneel)",
      ajouterPhotos: "Foto's toevoegen",
      aidePhotos: "Maximaal 5 foto's van elk hoogstens 10 MB: JPEG, PNG, WebP of HEIC.",
      retirer: 'Verwijderen',
      progression: "Foto's verzenden: {fait} van {total}",
      succesTitre: 'Offerteaanvraag verzonden',
      succes: 'BetaPro heeft uw aanvraag goed ontvangen. Wij nemen contact met u op om ze te bespreken en een bezoek te plannen.',
      parties: ['Uw gegevens', 'Uw project', "Uw foto's"],
    },
    contact: {
      intro: 'Kies wanneer BetaPro u terugbelt, of beschrijf uw project om een offerte te krijgen.',
      coordonnees: 'Onze gegevens',
      telephone: 'Telefoon',
      email: 'E-mail',
      adresse: 'Adres',
      horaires: 'Openingsuren',
      numeroEntreprise: 'Ondernemingsnummer',
    },
  },
}
