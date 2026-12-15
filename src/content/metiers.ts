import type { Langue } from '@/lib/i18n'
import type { CleImage } from './images'

export type MetierId =
  | 'gros-oeuvre'
  | 'toiture'
  | 'carrelage'
  | 'plomberie-chauffage'
  | 'electricite'
  | 'plafonnage-peinture-isolation'
  | 'construction-neuve'
  | 'renovation-complete'

export type Question = { question: string; reponse: string }

export type Metier = {
  id: MetierId
  slug: Record<Langue, string>
  nom: Record<Langue, string>
  resume: Record<Langue, string>
  intro: Record<Langue, string>
  compris: Record<Langue, string[]>
  faq: Record<Langue, Question[]>
  image: CleImage
}

/* Les textes des métiers ne promettent rien de précis (délai, prix,
   garantie chiffrée) : Salvatore les valide avant la mise en ligne. */
export const METIERS: Metier[] = [
  {
    id: 'gros-oeuvre',
    slug: { fr: 'gros-oeuvre-maconnerie', nl: 'ruwbouw-metselwerk' },
    nom: { fr: 'Gros œuvre et maçonnerie', nl: 'Ruwbouw en metselwerk' },
    resume: { fr: 'Fondations, murs, extensions', nl: 'Funderingen, muren, uitbreidingen' },
    intro: {
      fr: 'Le gros œuvre porte toute la maison. Fondations, murs porteurs, dalles, extensions : BetaPro réalise la structure et prépare le terrain pour les métiers qui suivent.',
      nl: 'De ruwbouw draagt het hele huis. Funderingen, dragende muren, vloerplaten, uitbreidingen: BetaPro bouwt de structuur en bereidt het werk voor de vakken die volgen.',
    },
    compris: {
      fr: [
        'Fondations et dalles de sol',
        'Murs porteurs et cloisons maçonnées',
        'Extensions et agrandissements',
        'Ouverture de murs, avec un calcul de stabilité',
        'Maçonnerie de façade en briques ou en blocs',
      ],
      nl: [
        'Funderingen en vloerplaten',
        'Dragende muren en gemetselde binnenmuren',
        'Uitbreidingen en aanbouwen',
        'Muuropeningen, met een stabiliteitsstudie',
        'Gevelmetselwerk in baksteen of blokken',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Faut-il un permis pour une extension ?',
          reponse:
            "Le plus souvent, oui. Les règles changent d'une commune et d'une région à l'autre : nous regardons votre situation lors de la visite.",
        },
        {
          question: 'Pouvez-vous ouvrir un mur porteur ?',
          reponse:
            "Oui. Un ingénieur calcule d'abord la poutre nécessaire, puis l'ouverture se fait avec un étançonnement provisoire.",
        },
        {
          question: "Qui s'occupe des métiers qui suivent ?",
          reponse:
            "BetaPro. La même équipe enchaîne avec la toiture, l'électricité, la plomberie et les finitions, sans que vous deviez chercher d'autres entreprises.",
        },
      ],
      nl: [
        {
          question: 'Is er een vergunning nodig voor een uitbreiding?',
          reponse:
            'Meestal wel. De regels verschillen per gemeente en per gewest: we bekijken uw situatie tijdens het bezoek.',
        },
        {
          question: 'Kunt u een dragende muur openmaken?',
          reponse:
            'Ja. Eerst berekent een ingenieur de nodige balk, daarna gebeurt de opening met een tijdelijke stutting.',
        },
        {
          question: 'Wie zorgt voor de werken die volgen?',
          reponse:
            'BetaPro. Dezelfde ploeg gaat verder met het dak, de elektriciteit, het sanitair en de afwerking, zonder dat u andere bedrijven moet zoeken.',
        },
      ],
    },
    image: 'grosOeuvre',
  },
  {
    id: 'toiture',
    slug: { fr: 'toiture', nl: 'dakwerken' },
    nom: { fr: 'Toiture', nl: 'Dakwerken' },
    resume: { fr: 'Charpente, couverture, isolation', nl: 'Dakgebinte, dakbedekking, isolatie' },
    intro: {
      fr: "Un toit en bon état protège tout le reste. BetaPro intervient sur la charpente, la couverture et l'isolation, pour un toit neuf comme pour une rénovation.",
      nl: 'Een goed dak beschermt al de rest. BetaPro werkt aan het dakgebinte, de dakbedekking en de isolatie, voor een nieuw dak en voor een renovatie.',
    },
    compris: {
      fr: [
        'Charpente neuve ou renforcée',
        'Couverture en tuiles ou en ardoises',
        'Isolation de la toiture',
        "Gouttières et descentes d'eau",
        'Réparations après une fuite',
      ],
      nl: [
        'Nieuw of versterkt dakgebinte',
        'Dakbedekking met pannen of leien',
        'Dakisolatie',
        'Dakgoten en regenpijpen',
        'Herstellingen na een lek',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Faut-il refaire tout le toit en cas de fuite ?',
          reponse:
            "Pas forcément. Nous regardons d'abord d'où vient l'eau : une réparation locale suffit parfois.",
        },
        {
          question: 'Pourquoi isoler la toiture ?',
          reponse:
            "Une grande part de la chaleur d'une maison s'échappe par le toit. L'isoler rend la maison plus confortable, en hiver comme en été.",
        },
        {
          question: 'Peut-on isoler en refaisant la couverture ?',
          reponse: "Oui, c'est même le bon moment : le toit est déjà ouvert.",
        },
      ],
      nl: [
        {
          question: 'Moet het hele dak opnieuw bij een lek?',
          reponse:
            'Niet altijd. We kijken eerst waar het water binnenkomt: soms volstaat een plaatselijke herstelling.',
        },
        {
          question: 'Waarom het dak isoleren?',
          reponse:
            'Een groot deel van de warmte van een huis ontsnapt via het dak. Isoleren maakt de woning comfortabeler, in de winter en in de zomer.',
        },
        {
          question: 'Kan het dak geïsoleerd worden bij een nieuwe dakbedekking?',
          reponse: 'Ja, dat is zelfs het goede moment: het dak ligt dan al open.',
        },
      ],
    },
    image: 'toiture',
  },
  {
    id: 'carrelage',
    slug: { fr: 'carrelage', nl: 'tegelwerk' },
    nom: { fr: 'Carrelage', nl: 'Tegelwerk' },
    resume: { fr: 'Sols, murs, salles de bain', nl: 'Vloeren, wanden, badkamers' },
    intro: {
      fr: 'Un carrelage bien posé dure des années. BetaPro prépare le support, pose les sols et les murs, et soigne les joints et les finitions.',
      nl: 'Goed gelegde tegels gaan jaren mee. BetaPro maakt de ondergrond klaar, betegelt vloeren en wanden, en werkt de voegen en details netjes af.',
    },
    compris: {
      fr: [
        'Chapes et mise à niveau du support',
        'Carrelage de sol',
        'Faïence murale',
        "Salles de bain et douches à l'italienne",
        'Plinthes, joints et finitions',
      ],
      nl: [
        'Dekvloeren en egalisatie van de ondergrond',
        'Vloertegels',
        'Wandtegels',
        'Badkamers en inloopdouches',
        'Plinten, voegen en afwerking',
      ],
    },
    faq: {
      fr: [
        {
          question: "Peut-on poser un nouveau carrelage sur l'ancien ?",
          reponse:
            "Parfois, si l'ancien est bien plat et bien collé. Sinon, on le retire. Nous le vérifions sur place.",
        },
        {
          question: 'Faut-il laisser sécher la chape avant la pose ?',
          reponse:
            "Oui. Le temps de séchage dépend de l'épaisseur et du type de chape : nous en tenons compte dans le planning.",
        },
        {
          question: 'Pouvez-vous refaire toute la salle de bain ?',
          reponse:
            "Oui. BetaPro s'occupe aussi de la plomberie, de l'électricité et des finitions : une seule équipe pour toute la pièce.",
        },
      ],
      nl: [
        {
          question: 'Kunnen nieuwe tegels over de oude gelegd worden?',
          reponse:
            'Soms, als de oude tegels vlak liggen en goed vastzitten. Anders worden ze verwijderd. We controleren dat ter plaatse.',
        },
        {
          question: 'Moet de dekvloer drogen voor het tegelen?',
          reponse:
            'Ja. De droogtijd hangt af van de dikte en het soort dekvloer: we houden er rekening mee in de planning.',
        },
        {
          question: 'Kunt u de hele badkamer vernieuwen?',
          reponse:
            'Ja. BetaPro doet ook het sanitair, de elektriciteit en de afwerking: één ploeg voor de hele ruimte.',
        },
      ],
    },
    image: 'carrelage',
  },
  {
    id: 'plomberie-chauffage',
    slug: { fr: 'plomberie-chauffage', nl: 'sanitair-verwarming' },
    nom: { fr: 'Plomberie et chauffage', nl: 'Sanitair en verwarming' },
    resume: { fr: 'Sanitaires, installation, remplacement', nl: 'Sanitair, installatie, vervanging' },
    intro: {
      fr: "Eau, évacuations, chauffage : BetaPro installe et remplace les équipements de la maison, en construction neuve comme en rénovation.",
      nl: 'Water, afvoer, verwarming: BetaPro plaatst en vervangt de installaties van de woning, in nieuwbouw en bij renovatie.',
    },
    compris: {
      fr: [
        "Arrivées d'eau et évacuations",
        'Raccordement des salles de bain et des cuisines',
        'Remplacement de sanitaires : WC, lavabos, douches',
        'Chauffage central et radiateurs',
        'Réparations',
      ],
      nl: [
        'Wateraanvoer en afvoer',
        'Aansluiting van badkamers en keukens',
        'Vervanging van sanitair: wc, lavabo, douche',
        'Centrale verwarming en radiatoren',
        'Herstellingen',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Pouvez-vous déplacer une salle de bain ou une cuisine ?',
          reponse:
            'Oui, en général. Il faut vérifier la pente des évacuations : nous la regardons lors de la visite.',
        },
        {
          question: "Faut-il couper l'eau pendant les travaux ?",
          reponse: "Seulement par moments, pour les raccordements. Nous vous prévenons à l'avance.",
        },
        {
          question: 'Remplacez-vous aussi les radiateurs ?',
          reponse:
            "Oui, seuls ou avec tout le circuit de chauffage, selon l'état de l'installation.",
        },
      ],
      nl: [
        {
          question: 'Kan een badkamer of keuken verplaatst worden?',
          reponse:
            'Meestal wel. Het verval van de afvoer moet gecontroleerd worden: we bekijken dat tijdens het bezoek.',
        },
        {
          question: 'Moet het water afgesloten worden tijdens de werken?',
          reponse: 'Alleen af en toe, voor de aansluitingen. We verwittigen u op voorhand.',
        },
        {
          question: 'Vervangt u ook radiatoren?',
          reponse:
            'Ja, apart of samen met de hele verwarmingskring, afhankelijk van de staat van de installatie.',
        },
      ],
    },
    image: 'plomberie',
  },
  {
    id: 'electricite',
    slug: { fr: 'electricite', nl: 'elektriciteit' },
    nom: { fr: 'Électricité', nl: 'Elektriciteit' },
    resume: { fr: 'Installation, mise en conformité', nl: 'Installatie, conformiteit' },
    intro: {
      fr: 'Une installation électrique sûre, adaptée à votre façon de vivre. BetaPro installe, rénove et met en conformité, en coordination avec les autres métiers du chantier.',
      nl: 'Een veilige elektrische installatie, aangepast aan hoe u leeft. BetaPro plaatst, vernieuwt en brengt in orde, in overleg met de andere vakken op de werf.',
    },
    compris: {
      fr: [
        'Installation complète en construction neuve',
        "Rénovation d'une installation existante",
        "Mise en conformité de l'installation",
        'Tableau électrique',
        'Prises, interrupteurs et éclairage',
      ],
      nl: [
        'Volledige installatie in nieuwbouw',
        'Renovatie van een bestaande installatie',
        'In orde brengen van de installatie',
        'Zekeringkast',
        'Stopcontacten, schakelaars en verlichting',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Mon installation doit-elle être contrôlée ?',
          reponse:
            "En Belgique, une installation électrique doit être contrôlée par un organisme agréé, notamment lors d'une vente ou après une rénovation importante.",
        },
        {
          question: "Faut-il casser les murs pour refaire l'électricité ?",
          reponse:
            "Il faut ouvrir des saignées pour passer les gaines. Les murs sont ensuite refermés et plafonnés : BetaPro s'occupe aussi de cette finition.",
        },
        {
          question: 'Pouvez-vous ajouter des prises ou des points lumineux ?',
          reponse: 'Oui, dans une installation existante ou pendant une rénovation.',
        },
      ],
      nl: [
        {
          question: 'Moet mijn installatie gekeurd worden?',
          reponse:
            'In België moet een elektrische installatie gekeurd worden door een erkend organisme, onder meer bij een verkoop of na een grote renovatie.',
        },
        {
          question: 'Moeten de muren opengebroken worden voor nieuwe elektriciteit?',
          reponse:
            'Er worden sleuven gemaakt voor de buizen. Daarna worden de muren gedicht en bepleisterd: BetaPro zorgt ook voor die afwerking.',
        },
        {
          question: 'Kunt u stopcontacten of lichtpunten bijplaatsen?',
          reponse: 'Ja, in een bestaande installatie of tijdens een renovatie.',
        },
      ],
    },
    image: 'electricite',
  },
  {
    id: 'plafonnage-peinture-isolation',
    slug: { fr: 'plafonnage-peinture-isolation', nl: 'pleisterwerk-schilderwerk-isolatie' },
    nom: { fr: 'Plafonnage, peinture, isolation', nl: 'Pleisterwerk, schilderwerk, isolatie' },
    resume: { fr: 'Plafonds, cloisons, finitions', nl: 'Plafonds, scheidingswanden, afwerking' },
    intro: {
      fr: 'Les finitions donnent son allure à la maison. BetaPro plafonne, isole et peint, pour des murs et des plafonds nets.',
      nl: 'De afwerking geeft het huis zijn uitstraling. BetaPro pleistert, isoleert en schildert, voor strakke muren en plafonds.',
    },
    compris: {
      fr: [
        'Plafonnage des murs et des plafonds',
        'Cloisons et faux plafonds',
        'Isolation des murs et des combles',
        'Peinture intérieure',
        'Enduits et préparation des supports',
      ],
      nl: [
        'Pleisterwerk op muren en plafonds',
        'Scheidingswanden en verlaagde plafonds',
        'Isolatie van muren en zolders',
        'Binnenschilderwerk',
        'Plamuren en voorbereiding van de ondergrond',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Combien de temps attendre avant de peindre un plafonnage ?',
          reponse:
            "Le plafonnage doit être bien sec, ce qui prend en général plusieurs semaines selon l'épaisseur et la saison.",
        },
        {
          question: "Peut-on isoler par l'intérieur ?",
          reponse:
            "Oui, quand l'isolation par l'extérieur n'est pas possible. Elle prend un peu de place dans la pièce : nous en parlons avec vous avant de choisir.",
        },
        {
          question: 'Faites-vous aussi des cloisons ?',
          reponse: 'Oui, en plaques de plâtre ou en blocs, pour redistribuer les pièces.',
        },
      ],
      nl: [
        {
          question: 'Hoe lang moet pleisterwerk drogen voor het schilderen?',
          reponse:
            'Het pleisterwerk moet goed droog zijn, wat meestal enkele weken duurt, afhankelijk van de dikte en het seizoen.',
        },
        {
          question: 'Kan er langs de binnenkant geïsoleerd worden?',
          reponse:
            'Ja, als isoleren langs de buitenkant niet kan. Het neemt wat plaats in de kamer in: we bespreken het samen voor de keuze valt.',
        },
        {
          question: 'Plaatst u ook scheidingswanden?',
          reponse: 'Ja, in gipsplaten of in blokken, om de ruimtes anders in te delen.',
        },
      ],
    },
    image: 'plafonnage',
  },
  {
    id: 'construction-neuve',
    slug: { fr: 'construction-neuve', nl: 'nieuwbouw' },
    nom: { fr: 'Construction neuve', nl: 'Nieuwbouw' },
    resume: { fr: 'Maisons, agrandissements', nl: 'Woningen, uitbreidingen' },
    intro: {
      fr: 'De la fondation aux finitions, BetaPro construit votre maison et coordonne tous les métiers du chantier. Vous avez un seul interlocuteur du début à la fin.',
      nl: 'Van fundering tot afwerking bouwt BetaPro uw woning en coördineert alle vakken op de werf. U hebt één aanspreekpunt van begin tot einde.',
    },
    compris: {
      fr: [
        'Gros œuvre et structure',
        'Toiture',
        'Techniques : électricité, plomberie, chauffage',
        'Plafonnage, carrelage et finitions',
        'Agrandissements et annexes',
        'Coordination de tous les métiers',
      ],
      nl: [
        'Ruwbouw en structuur',
        'Dakwerken',
        'Technieken: elektriciteit, sanitair, verwarming',
        'Pleisterwerk, tegelwerk en afwerking',
        'Uitbreidingen en bijgebouwen',
        'Coördinatie van alle vakken',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Travaillez-vous avec mon architecte ?',
          reponse:
            'Oui. En Belgique, une construction neuve demande un architecte : BetaPro réalise les travaux à partir de ses plans.',
        },
        {
          question: 'Qui coordonne les différents métiers ?',
          reponse:
            "BetaPro. Les métiers s'enchaînent dans le bon ordre, avec un seul interlocuteur pour vous.",
        },
        {
          question: 'Construisez-vous aussi des agrandissements ?',
          reponse: 'Oui : une extension ou une annexe, raccordée à la maison existante.',
        },
      ],
      nl: [
        {
          question: 'Werkt u samen met mijn architect?',
          reponse:
            'Ja. In België is voor nieuwbouw een architect nodig: BetaPro voert de werken uit op basis van zijn plannen.',
        },
        {
          question: 'Wie coördineert de verschillende vakken?',
          reponse:
            'BetaPro. De vakken volgen elkaar in de juiste volgorde op, met één aanspreekpunt voor u.',
        },
        {
          question: 'Bouwt u ook uitbreidingen?',
          reponse: 'Ja: een aanbouw of een bijgebouw, aangesloten op de bestaande woning.',
        },
      ],
    },
    image: 'constructionNeuve',
  },
  {
    id: 'renovation-complete',
    slug: { fr: 'renovation-complete', nl: 'totaalrenovatie' },
    nom: { fr: 'Rénovation complète', nl: 'Totaalrenovatie' },
    resume: { fr: 'Toute la maison, tous les métiers', nl: 'Het hele huis, alle vakken' },
    intro: {
      fr: 'Vous rénovez une maison entière ? Nous enchaînons tous les métiers dans le bon ordre, sans temps mort entre les équipes. Clé sur porte.',
      nl: 'Renoveert u een volledige woning? Wij laten alle vakken in de juiste volgorde op elkaar volgen, zonder wachttijd tussen de ploegen. Sleutel op de deur.',
    },
    compris: {
      fr: [
        "Visite et devis de l'ensemble des travaux",
        'Démolition et évacuation',
        'Gros œuvre, toiture et techniques',
        'Isolation, plafonnage et carrelage',
        'Peinture et finitions',
        'Un seul interlocuteur du début à la fin',
      ],
      nl: [
        'Bezoek en offerte voor alle werken',
        'Afbraak en afvoer',
        'Ruwbouw, dak en technieken',
        'Isolatie, pleisterwerk en tegelwerk',
        'Schilderwerk en afwerking',
        'Eén aanspreekpunt van begin tot einde',
      ],
    },
    faq: {
      fr: [
        {
          question: 'Puis-je habiter la maison pendant les travaux ?',
          reponse:
            "Cela dépend de l'ampleur du chantier. Pour une rénovation complète, il est souvent plus simple de loger ailleurs : nous en parlons lors de la visite.",
        },
        {
          question: 'Dans quel ordre se font les travaux ?',
          reponse:
            'En général : démolition, gros œuvre, toiture, techniques (électricité, plomberie, chauffage), isolation et plafonnage, puis carrelage, peinture et finitions.',
        },
        {
          question: 'Pourquoi confier tout le chantier à une seule entreprise ?',
          reponse:
            "Vous n'avez qu'un interlocuteur, les métiers sont coordonnés, et personne n'attend qu'un autre corps de métier ait fini.",
        },
      ],
      nl: [
        {
          question: 'Kan ik in het huis blijven wonen tijdens de werken?',
          reponse:
            'Dat hangt af van de omvang van de werf. Bij een totaalrenovatie is elders logeren vaak eenvoudiger: we bespreken het tijdens het bezoek.',
        },
        {
          question: 'In welke volgorde gebeuren de werken?',
          reponse:
            'Meestal: afbraak, ruwbouw, dak, technieken (elektriciteit, sanitair, verwarming), isolatie en pleisterwerk, daarna tegelwerk, schilderwerk en afwerking.',
        },
        {
          question: 'Waarom de hele werf aan één bedrijf toevertrouwen?',
          reponse:
            'U hebt één aanspreekpunt, de vakken zijn op elkaar afgestemd, en niemand wacht tot een ander vak klaar is.',
        },
      ],
    },
    image: 'renovationComplete',
  },
]

/* Les 7 tuiles de l'accueil : la rénovation complète a sa propre section. */
export const METIERS_TUILES: MetierId[] = METIERS.filter((m) => m.id !== 'renovation-complete').map(
  (m) => m.id,
)

export function metierParId(id: MetierId): Metier {
  const metier = METIERS.find((m) => m.id === id)
  if (!metier) throw new Error(`Métier inconnu : ${id}`)
  return metier
}

/** Le métier d'une adresse /services/<slug>, dans la langue de cette adresse. */
export function metierDepuisSlug(slug: string, langue: Langue): MetierId | null {
  return METIERS.find((m) => m.slug[langue] === slug)?.id ?? null
}

export function estMetier(valeur: unknown): valeur is MetierId {
  return METIERS.some((m) => m.id === valeur)
}
