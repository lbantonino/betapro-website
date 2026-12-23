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

export type Metier = {
  id: MetierId
  slug: Record<Langue, string>
  nom: Record<Langue, string>
  resume: Record<Langue, string>
  intro: Record<Langue, string>
  /** Un paragraphe qui explique le métier, sur sa page. */
  description: Record<Langue, string>
  compris: Record<Langue, string[]>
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
    description: {
      fr: "Le gros œuvre, c'est la structure de la maison : les fondations, les murs porteurs, les dalles et la maçonnerie. Tout ce qui vient ensuite, la toiture, les techniques et les finitions, repose sur lui. BetaPro réalise ces travaux pour une construction neuve, une extension ou une transformation, par exemple l'ouverture d'un mur porteur. Nous suivons les plans de l'architecte et, quand il le faut, les calculs d'un ingénieur en stabilité. Les murs sont montés d'aplomb et de niveau, pour que les métiers qui suivent travaillent sur une base saine.",
      nl: "De ruwbouw is de structuur van het huis: de funderingen, de dragende muren, de vloerplaten en het metselwerk. Alles wat daarna komt, het dak, de technieken en de afwerking, rust erop. BetaPro voert die werken uit voor een nieuwbouw, een uitbreiding of een verbouwing, bijvoorbeeld het openmaken van een dragende muur. We volgen de plannen van de architect en, waar nodig, de berekeningen van een stabiliteitsingenieur. De muren worden loodrecht en waterpas opgetrokken, zodat de vakken die volgen op een gezonde basis werken.",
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
    description: {
      fr: "La toiture protège toute la maison de la pluie, du vent et du froid. Elle comprend la charpente, qui porte le toit, la couverture en tuiles ou en ardoises, l'isolation et l'évacuation de l'eau par les gouttières. BetaPro pose des toitures neuves et rénove les toits existants : renforcer une charpente, remplacer une couverture usée, isoler sous la toiture ou réparer après une fuite. Refaire la couverture est souvent le bon moment pour isoler, puisque le toit est déjà ouvert : nous en parlons avec vous lors de la visite.",
      nl: "Het dak beschermt het hele huis tegen regen, wind en koude. Het bestaat uit het dakgebinte, dat het dak draagt, de dakbedekking met pannen of leien, de isolatie en de afvoer van het water via de dakgoten. BetaPro plaatst nieuwe daken en vernieuwt bestaande: een dakgebinte versterken, een versleten dakbedekking vervangen, onder het dak isoleren of herstellen na een lek. Een nieuwe dakbedekking is vaak het goede moment om te isoleren, want het dak ligt dan al open: we bespreken het met u tijdens het bezoek.",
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
    description: {
      fr: "Le carrelage habille les sols et les murs des pièces qui doivent résister à l'eau et au passage : salles de bain, cuisines, halls d'entrée, terrasses. Une belle pose commence par un support sain. BetaPro prépare d'abord la chape ou le mur, pour qu'il soit plat, solide et sec, puis pose le carrelage selon le calepinage choisi avec vous. Grands formats, faïence murale, douche à l'italienne avec son étanchéité : chaque détail compte, jusqu'aux joints, aux plinthes et aux finitions autour des sanitaires.",
      nl: "Tegels bekleden de vloeren en muren van ruimtes die tegen water en veel verkeer moeten kunnen: badkamers, keukens, inkomhallen, terrassen. Mooi tegelwerk begint bij een gezonde ondergrond. BetaPro maakt eerst de dekvloer of de muur klaar, zodat die vlak, stevig en droog is, en legt dan de tegels volgens het legplan dat we samen kiezen. Grote formaten, wandtegels, een inloopdouche met zijn waterdichting: elk detail telt, tot de voegen, de plinten en de afwerking rond het sanitair.",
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
    description: {
      fr: "La plomberie amène l'eau dans la maison et l'évacue : arrivées d'eau chaude et froide, évacuations, raccordement de la cuisine et de la salle de bain. Le chauffage central, avec son circuit et ses radiateurs, fait partie du même métier. BetaPro installe le tout dans une construction neuve, et remplace ou déplace les équipements dans une rénovation. Les tuyaux sont posés avant les finitions, en coordination avec le carreleur et le plafonneur, pour que rien ne doive être cassé après coup.",
      nl: "Het sanitair brengt het water in huis en voert het weer af: aanvoer van warm en koud water, afvoeren, de aansluiting van keuken en badkamer. De centrale verwarming, met haar leidingen en radiatoren, hoort bij hetzelfde vak. BetaPro plaatst alles in een nieuwbouw, en vervangt of verplaatst de installaties bij een renovatie. De leidingen worden gelegd voor de afwerking, in overleg met de tegelzetter en de stukadoor, zodat achteraf niets opengebroken moet worden.",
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
    description: {
      fr: "L'électricité, c'est l'installation qui alimente toute la maison : le tableau, les circuits, les prises, les interrupteurs et l'éclairage. En Belgique, elle doit respecter le RGIE et être contrôlée par un organisme agréé. BetaPro réalise l'installation complète d'une construction neuve, rénove une installation ancienne ou la met en conformité. Nous plaçons les prises et les points lumineux là où vous en avez besoin, puis les saignées sont refermées et plafonnées, en coordination avec les autres métiers du chantier.",
      nl: "Elektriciteit is de installatie die het hele huis van stroom voorziet: de zekeringkast, de kringen, de stopcontacten, de schakelaars en de verlichting. In België moet ze voldoen aan het AREI en gekeurd worden door een erkend organisme. BetaPro voert de volledige installatie van een nieuwbouw uit, vernieuwt een oude installatie of brengt ze in orde. We plaatsen de stopcontacten en lichtpunten waar u ze nodig hebt, daarna worden de sleuven gedicht en bepleisterd, in overleg met de andere vakken op de werf.",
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
    description: {
      fr: "Le plafonnage, la peinture et l'isolation donnent à la maison son confort et son allure. Le plafonneur applique l'enduit qui rend les murs et les plafonds lisses et droits, et monte les cloisons et les faux plafonds. L'isolation des murs et des combles garde la chaleur en hiver et la fraîcheur en été. La peinture vient en dernier, sur un support bien sec et bien préparé. BetaPro enchaîne ces trois étapes avec la même équipe, pour des pièces prêtes à vivre.",
      nl: "Pleisterwerk, schilderwerk en isolatie geven het huis zijn comfort en zijn uitstraling. De stukadoor brengt het pleister aan dat muren en plafonds glad en recht maakt, en plaatst scheidingswanden en verlaagde plafonds. De isolatie van muren en zolders houdt de warmte binnen in de winter en de koelte in de zomer. Het schilderwerk komt als laatste, op een goed droge en goed voorbereide ondergrond. BetaPro laat die drie stappen door dezelfde ploeg uitvoeren, voor ruimtes die klaar zijn om in te wonen.",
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
    description: {
      fr: "Construire une maison, c'est une suite de métiers qui doivent s'enchaîner sans accroc : fondations et gros œuvre, toiture, électricité, plomberie, chauffage, isolation, plafonnage, carrelage et finitions. BetaPro les réalise tous, à partir des plans de votre architecte. Vous n'avez qu'un interlocuteur pour tout le chantier : il organise le planning, coordonne les équipes et vous tient au courant de l'avancement. Le même suivi vaut pour une extension ou une annexe raccordée à votre maison.",
      nl: "Een huis bouwen is een reeks vakken die vlot op elkaar moeten volgen: funderingen en ruwbouw, dak, elektriciteit, sanitair, verwarming, isolatie, pleisterwerk, tegelwerk en afwerking. BetaPro voert ze allemaal uit, op basis van de plannen van uw architect. U hebt één aanspreekpunt voor de hele werf: die stelt de planning op, coördineert de ploegen en houdt u op de hoogte van de vorderingen. Dezelfde opvolging geldt voor een uitbreiding of een bijgebouw aan uw woning.",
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
    description: {
      fr: "Une rénovation complète transforme une maison de fond en comble : démolition, structure, toiture, techniques, isolation et finitions. Le plus difficile est d'enchaîner les métiers dans le bon ordre, sans que l'un attende l'autre. BetaPro prend tout le chantier en charge, de la visite et du devis jusqu'à la remise des clés. Vous savez où en sont les travaux, et vous n'avez qu'un seul interlocuteur, du premier coup de marteau à la dernière couche de peinture.",
      nl: "Een totaalrenovatie vernieuwt een woning van onder tot boven: afbraak, structuur, dak, technieken, isolatie en afwerking. Het moeilijkste is de vakken in de juiste volgorde te laten volgen, zonder dat de ene op de andere wacht. BetaPro neemt de hele werf op zich, van het bezoek en de offerte tot de sleuteloverdracht. U weet hoe ver de werken staan, en u hebt één aanspreekpunt, van de eerste hamerslag tot de laatste verflaag.",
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
