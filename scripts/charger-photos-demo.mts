/* Charge les photos de démonstration dans Cloudinary.
 *
 *   node --env-file=.env.local scripts/charger-photos-demo.mts [dossier]
 *   node --env-file=.env.local scripts/charger-photos-demo.mts --essai [dossier]
 *
 * Le dossier contient les photos JPEG (par défaut docs/maquette/photos-unsplash).
 * Chaque photo du dossier devient une image fixe du site (betapro/site/<nom>).
 * Les photos de la liste REALISATIONS deviennent aussi des réalisations de
 * démonstration (betapro/realisations/<nom>), marquées « demo » : elles
 * disparaissent des réalisations avec PHOTOS_DEMO=masquees. Une réalisation est
 * cherchée d'abord dans le sous-dossier realisations/ (photos qui ne servent
 * qu'aux réalisations), puis dans le dossier. Relancer le script remplace les
 * photos existantes.
 *
 * Avec --essai, seules les réalisations de démonstration partent, dans l'espace
 * d'essai de l'admin (essai/betapro/realisations, étiquette « essai-realisation »,
 * plus « demo »). Les photos fixes du site ne sont pas rechargées : les deux
 * espaces partagent betapro/site. */
import { existsSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { v2 as cloudinary } from 'cloudinary'

type Realisation = {
  fichier: string
  metier: string
  titre: [fr: string, nl: string]
  legende: [fr: string, nl: string]
}

const REALISATIONS: Realisation[] = [
  {
    fichier: 'sdb-marbre',
    metier: 'carrelage',
    titre: ['Salle de bain en marbre', 'Badkamer in marmer'],
    legende: [
      'Murs et sol en marbre clair, vasque suspendue et éclairage indirect.',
      'Wanden en vloer in licht marmer, hangende wastafel en indirecte verlichting.',
    ],
  },
  {
    fichier: 'cuisine',
    metier: 'renovation-complete',
    titre: ['Cuisine ouverte', 'Open keuken'],
    legende: [
      'Cuisine blanche ouverte, avec îlot central et plancher en bois.',
      'Witte open keuken met kookeiland en houten vloer.',
    ],
  },
  {
    fichier: 'salon-sombre',
    metier: 'plafonnage-peinture-isolation',
    titre: ['Salon', 'Woonkamer'],
    legende: [
      'Salon aux tons sombres, mur à lattes et éclairage tamisé.',
      'Woonkamer in donkere tinten, met latwand en gedempte verlichting.',
    ],
  },
  {
    fichier: 'sdb-baignoire-noire',
    metier: 'plomberie-chauffage',
    titre: ["Salle d'eau", 'Badkamer'],
    legende: ['Baignoire îlot noire devant une fenêtre étroite.', 'Zwart vrijstaand bad voor een smal raam.'],
  },
  {
    fichier: 'maison-contemporaine',
    metier: 'construction-neuve',
    titre: ['Maison contemporaine', 'Hedendaagse woning'],
    legende: ['Maison à toit plat, grandes baies vitrées et terrasse.', 'Woning met plat dak, grote ramen en terras.'],
  },
  {
    fichier: 'toiture-tuiles',
    metier: 'toiture',
    titre: ['Pose de tuiles', 'Plaatsen van dakpannen'],
    legende: [
      "Couvreurs qui posent des tuiles sur les lattes d'une toiture.",
      'Dakwerkers die pannen op de panlatten van een dak leggen.',
    ],
  },
  {
    fichier: 'sdb-carrelage-gris',
    metier: 'carrelage',
    titre: ['Salle de bain grise', 'Grijze badkamer'],
    legende: [
      'Grand carrelage gris au sol et aux murs, avec baignoire et douche.',
      'Grote grijze tegels op vloer en wanden, met bad en douche.',
    ],
  },
  {
    fichier: 'maison-briques-nuit',
    metier: 'gros-oeuvre',
    titre: ['Façade en briques', 'Bakstenen gevel'],
    legende: [
      'Maison en briques à la tombée de la nuit, fenêtres éclairées.',
      'Bakstenen woning bij valavond, met verlichte ramen.',
    ],
  },
  // À partir d'ici, les photos viennent du sous-dossier realisations/ : quatre par métier en tout.
  {
    fichier: 'tableau-mesure',
    metier: 'electricite',
    titre: ["Contrôle d'un tableau électrique", 'Controle van een verdeelkast'],
    legende: [
      "Mesures au multimètre sur les disjoncteurs d'un tableau électrique.",
      'Metingen met een multimeter op de automaten van een verdeelkast.',
    ],
  },
  {
    fichier: 'chantier-echafaudage',
    metier: 'construction-neuve',
    titre: ['Chantier sous échafaudage', 'Werf onder stelling'],
    legende: [
      'Murs en briques montés, charpente en place et échafaudage tout autour.',
      'Bakstenen muren opgetrokken, dakgebinte geplaatst en stelling rondom.',
    ],
  },
  {
    fichier: 'carreleur-decoupe',
    metier: 'carrelage',
    titre: ['Découpe de carrelage', 'Tegels op maat snijden'],
    legende: [
      "Découpe d'un carreau à la meuleuse, sur l'établi du chantier.",
      'Een tegel op maat snijden met de slijpschijf, op de werkbank van de werf.',
    ],
  },
  {
    fichier: 'radiateur',
    metier: 'plomberie-chauffage',
    titre: ['Radiateur sous fenêtre', 'Radiator onder het raam'],
    legende: ['Radiateur blanc posé sous une fenêtre de séjour.', 'Witte radiator onder een raam in de leefruimte.'],
  },
  {
    fichier: 'toiture-lucarne',
    metier: 'toiture',
    titre: ['Toiture en tuiles', 'Pannendak'],
    legende: [
      'Toiture en tuiles de terre cuite, avec lucarne et cheminées en briques.',
      'Dak in gebakken pannen, met dakkapel en bakstenen schouwen.',
    ],
  },
  {
    fichier: 'cuisine-ilot',
    metier: 'renovation-complete',
    titre: ['Cuisine avec îlot', 'Keuken met eiland'],
    legende: [
      'Grand îlot, baies vitrées vers la terrasse et sol en carrelage clair.',
      'Groot eiland, glazen schuifdeuren naar het terras en lichte tegelvloer.',
    ],
  },
  {
    fichier: 'peinture-rouleau',
    metier: 'plafonnage-peinture-isolation',
    titre: ['Mise en peinture', 'Schilderwerk'],
    legende: [
      'Couche de peinture blanche au rouleau sur un mur enduit.',
      'Witte verflaag met de rol op een bepleisterde muur.',
    ],
  },
  {
    fichier: 'macon-blocs',
    metier: 'gros-oeuvre',
    titre: ['Maçonnerie en blocs', 'Metselwerk in blokken'],
    legende: ['Pose de blocs au mortier-colle, rang par rang.', 'Blokken lijmen met lijmmortel, laag per laag.'],
  },
  {
    fichier: 'disjoncteurs',
    metier: 'electricite',
    titre: ['Tableau de disjoncteurs', 'Verdeelkast met automaten'],
    legende: [
      'Rangée de disjoncteurs et répartiteurs dans un tableau électrique.',
      'Rij automaten en verdeelblokken in een verdeelkast.',
    ],
  },
  {
    fichier: 'maison-neuve',
    metier: 'construction-neuve',
    titre: ['Maison neuve', 'Nieuwbouwwoning'],
    legende: [
      "Maison terminée avec toiture sombre, juste avant l'aménagement des abords.",
      'Afgewerkte woning met donker dak, net vóór de aanleg van de omgeving.',
    ],
  },
  {
    fichier: 'carrelage-vert',
    metier: 'carrelage',
    titre: ['Faïence verte', 'Groene wandtegels'],
    legende: [
      'Carreaux étroits vert sauge, posés à joints alignés.',
      'Smalle saliegroene tegels, gelegd met doorlopende voegen.',
    ],
  },
  {
    fichier: 'chaufferie',
    metier: 'plomberie-chauffage',
    titre: ['Chaufferie', 'Stookplaats'],
    legende: [
      'Tuyauterie, vannes et circulateurs autour de la chaudière.',
      'Leidingen, kranen en circulatiepompen rond de verwarmingsketel.',
    ],
  },
  {
    fichier: 'couvreur-visseuse',
    metier: 'toiture',
    titre: ['Couverture en bardeaux', 'Dakbedekking met shingles'],
    legende: [
      'Couvreur qui fixe des bardeaux bitumés sur un toit en pente.',
      'Dakwerker die bitumen shingles op een hellend dak bevestigt.',
    ],
  },
  {
    fichier: 'cuisine-en-travaux',
    metier: 'renovation-complete',
    titre: ['Cuisine en travaux', 'Keuken in renovatie'],
    legende: [
      'Meubles protégés sous bâche pendant la rénovation de la pièce.',
      'Kasten afgedekt met folie tijdens de renovatie van de ruimte.',
    ],
  },
  {
    fichier: 'isolation-murs',
    metier: 'plafonnage-peinture-isolation',
    titre: ['Isolation des murs', 'Muurisolatie'],
    legende: [
      'Pièce mise à nu, isolant posé entre les montants avant les plaques.',
      'Ruimte gestript, isolatie tussen de stijlen vóór de platen.',
    ],
  },
  {
    fichier: 'maconnerie-blocs',
    metier: 'gros-oeuvre',
    titre: ['Mur en blocs de béton', 'Muur in betonblokken'],
    legende: [
      'Blocs de béton posés à la truelle, joint par joint.',
      'Betonblokken metselen met de troffel, voeg per voeg.',
    ],
  },
  {
    fichier: 'interrupteur-pose',
    metier: 'electricite',
    titre: ["Pose d'un interrupteur", 'Plaatsen van een schakelaar'],
    legende: [
      "Mécanisme d'interrupteur raccordé dans sa boîte d'encastrement.",
      'Schakelaarmechanisme aangesloten in de inbouwdoos.',
    ],
  },
  {
    fichier: 'maison-ossature',
    metier: 'construction-neuve',
    titre: ['Maison en ossature bois', 'Houtskeletwoning'],
    legende: [
      'Murs en panneaux de bois et châssis prêts à être posés.',
      'Wanden in houten platen en ramen klaar om geplaatst te worden.',
    ],
  },
  {
    fichier: 'tuyauterie-cloison',
    metier: 'plomberie-chauffage',
    titre: ['Tuyauterie encastrée', 'Ingebouwde leidingen'],
    legende: [
      'Alimentations et évacuations posées dans la cloison, avant de refermer les murs.',
      'Toevoer- en afvoerleidingen in de wand, vóór het dichtmaken van de muren.',
    ],
  },
  {
    fichier: 'couvreur-bardeaux',
    metier: 'toiture',
    titre: ['Approvisionnement du toit', 'Materiaal naar het dak'],
    legende: [
      'Couvreur qui monte des paquets de bardeaux sur la toiture.',
      'Dakwerker die pakken shingles over het dak draagt.',
    ],
  },
  {
    fichier: 'renovation-en-cours',
    metier: 'renovation-complete',
    titre: ['Rénovation lourde', 'Zware renovatie'],
    legende: [
      "Pièce vidée jusqu'au gros œuvre, plafond soutenu par des étançons.",
      'Ruimte gestript tot de ruwbouw, plafond ondersteund met stutten.',
    ],
  },
  {
    fichier: 'peintre-echafaudage',
    metier: 'plafonnage-peinture-isolation',
    titre: ['Peinture des plafonds', 'Plafonds schilderen'],
    legende: [
      'Peintre sur un échafaudage roulant pour traiter un plafond haut.',
      'Schilder op een rolsteiger voor een hoog plafond.',
    ],
  },
  {
    fichier: 'echafaudage-briques',
    metier: 'gros-oeuvre',
    titre: ['Démolition et reprise', 'Afbraak en herstel'],
    legende: [
      "Ouvrier sur l'échafaudage, à côté d'un mur en briques en cours de démolition.",
      'Arbeider op de stelling, naast een bakstenen muur die wordt afgebroken.',
    ],
  },
  {
    fichier: 'boite-derivation',
    metier: 'electricite',
    titre: ['Boîte de dérivation', 'Aftakdoos'],
    legende: [
      'Fils raccordés par des bornes de connexion dans une boîte encastrée.',
      'Draden verbonden met aansluitklemmen in een inbouwdoos.',
    ],
  },
]

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('Il manque CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY ou CLOUDINARY_API_SECRET dans .env.local.')
  process.exit(1)
}
cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
})

const args = process.argv.slice(2)
const essai = args.includes('--essai')
const dossier = args.find((a) => !a.startsWith('--')) ?? 'docs/maquette/photos-unsplash'
const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.jpg'))

/* L'espace d'essai reprend les noms de l'admin (src/lib/admin/espace.ts). */
const dossierRealisations = essai ? 'essai/betapro/realisations' : 'betapro/realisations'
const etiquetteRealisation = essai ? 'essai-realisation' : 'realisation'

for (const f of essai ? [] : fichiers) {
  const nom = basename(f, '.jpg')
  await cloudinary.uploader.upload(join(dossier, f), {
    public_id: `betapro/site/${nom}`,
    asset_folder: 'betapro/site',
    overwrite: true,
    invalidate: true,
    tags: ['site', 'demo'],
  })
  console.log(`site : ${nom}`)
}

for (const [i, r] of REALISATIONS.entries()) {
  const dansSousDossier = join(dossier, 'realisations', `${r.fichier}.jpg`)
  const chemin = existsSync(dansSousDossier) ? dansSousDossier : join(dossier, `${r.fichier}.jpg`)
  await cloudinary.uploader.upload(chemin, {
    public_id: `${dossierRealisations}/${r.fichier}`,
    asset_folder: dossierRealisations,
    overwrite: true,
    invalidate: true,
    tags: [etiquetteRealisation, 'demo'],
    context: {
      titre_fr: r.titre[0],
      titre_nl: r.titre[1],
      legende_fr: r.legende[0],
      legende_nl: r.legende[1],
      metier: r.metier,
      publiee: '1',
      ordre: String(i + 1),
    },
  })
  console.log(`réalisation : ${r.fichier}`)
}

console.log(
  essai
    ? `${REALISATIONS.length} réalisations envoyées dans l'espace d'essai`
    : `${fichiers.length} photos du site et ${REALISATIONS.length} réalisations envoyées`,
)
