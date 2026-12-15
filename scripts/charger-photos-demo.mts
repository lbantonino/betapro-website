/* Charge les photos de démonstration dans Cloudinary.
 *
 *   node --env-file=.env.local scripts/charger-photos-demo.mts [dossier]
 *
 * Le dossier contient les photos JPEG (par défaut docs/maquette/photos-unsplash).
 * Chaque photo devient une image fixe du site (betapro/site/<nom>), et huit
 * d'entre elles deviennent aussi des réalisations de démonstration
 * (betapro/realisations/<nom>), marquées « demo » : elles disparaissent des
 * réalisations avec PHOTOS_DEMO=masquees. Relancer le script remplace les
 * photos existantes. */
import { readdirSync } from 'node:fs'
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
    legende: ['Cuisine blanche ouverte, avec îlot central et plancher en bois.', 'Witte open keuken met kookeiland en houten vloer.'],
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

const dossier = process.argv[2] ?? 'docs/maquette/photos-unsplash'
const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.jpg'))

for (const f of fichiers) {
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
  await cloudinary.uploader.upload(join(dossier, `${r.fichier}.jpg`), {
    public_id: `betapro/realisations/${r.fichier}`,
    asset_folder: 'betapro/realisations',
    overwrite: true,
    invalidate: true,
    tags: ['realisation', 'demo'],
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

console.log(`${fichiers.length} photos du site et ${REALISATIONS.length} réalisations envoyées`)
