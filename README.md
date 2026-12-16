# BetaPro

Site vitrine de **Betapro SRL**, entreprise générale du bâtiment basée à Dilbeek, qui couvre tous les corps de métier partout en Belgique. Le site est bilingue (français et néerlandais) et a un objectif simple : qu'un visiteur demande à être rappelé, ou demande un devis.

## Fonctionnalités

- **Accueil** : héros plein écran sur trois photos qui se relaient (bâtir, rénover, finir), 7 tuiles métiers, trois façons de faire appel à BetaPro (construire, tout rénover, un seul service) en cartes au texte posé sur la photo, mosaïque des 4 dernières réalisations (chaque photo s'ouvre dans la visionneuse) et une case vers toutes les réalisations, questions fréquentes, bloc « Être rappelé » posé sur une photo, avec les 4 étapes d'un chantier et le formulaire.
- **Services** : vue d'ensemble en cartes photo, puis une page par métier (8 au total) avec un paragraphe qui explique le métier (sa première phrase en blanc), ce qui est compris dans un bloc rouge, et « Nos réalisations en … » (par exemple « en toiture »), les photos de chantier du métier (à partir de 3), qui s'ouvrent dans la visionneuse. La barre du haut n'a pas de fond et suit la largeur du site (le logo commence au même bord que le titre du héros, dont le haut est un peu assombri) : le logo rouge de BetaPro, puis Accueil, Services, Réalisations, Contact et FR / NL. Dès qu'on fait défiler, les liens et FR / NL filent vers la droite et se fondent dans un bouton ☰ à trois traits égaux ; le logo reste à gauche, et un voile noir et flou en haut de l'écran garde le logo et le bouton bien lisibles ; tout en haut, les liens reviennent. « Services » déroule un panneau noir sur toute la largeur de l'écran, avec un carré en photo par métier. Le bouton ☰ (toujours là sur téléphone) ouvre un menu noir plein écran : les pages en très grands titres, tous les métiers en photo (en grille sur ordinateur ; sur téléphone, une rangée à faire défiler du doigt, annoncée par « Nos 8 métiers » et « Glissez → », avec une troisième vignette coupée et une barre rouge qui avance), FR / NL et le rappel.
- **Réalisations** : galerie filtrable par métier (étiquettes sur ordinateur, liste déroulante sur téléphone ; filtre gardé dans l'adresse), visionneuse plein écran (photo à gauche, titre et légende à droite), au clavier et au doigt. Ses flèches restent à la même place d'une photo à l'autre : aux bords de l'espace de la photo sur ordinateur, en bas de l'écran sur téléphone. La page n'existe qu'à partir de 4 photos publiées.
- **Être rappelé** : le visiteur choisit un jour ouvrable (10 jours proposés, sans les jours fériés belges) et un moment de la journée.
- **Demande de devis** : coordonnées, commune, types de travaux, description et jusqu'à 5 photos, envoyées directement du navigateur vers Cloudinary.
- **Contact** (coordonnées, rappel et devis), **mentions légales, confidentialité**, page 404 bilingue.
- **Chaque demande** est enregistrée, puis envoyée par e-mail au gérant (avec boutons « Appeler » et « WhatsApp »), et un accusé de réception part au client s'il a donné son e-mail.
- **Entretien mensuel** : les demandes de plus de 12 mois sont effacées avec leurs photos, comme les photos d'un devis jamais envoyé, et un point mensuel part par e-mail.
- **Relance des e-mails** : si l'e-mail d'une demande ne part pas (Brevo en panne), il est renvoyé à Salvatore toutes les heures jusqu'à ce qu'il parte.
- **Référencement** : titre et description par page, `hreflang` fr-BE / nl-BE, plan du site, données structurées `GeneralContractor`.

## Pile technique

| Rôle | Outil |
| --- | --- |
| Site | Next.js 16 (App Router), React 19, TypeScript |
| Style | Tailwind CSS 4, polices Barlow et Barlow Condensed |
| Validation | Zod 4 |
| Hébergement, stockage des demandes, tâches planifiées | Netlify, Netlify Blobs, fonctions planifiées |
| Photos | Cloudinary |
| E-mails | Brevo (API transactionnelle) |
| Anti-spam | Cloudflare Turnstile, piège à robots, limite par adresse IP |
| Tests | Vitest, Testing Library, Playwright |

## Architecture

### Le parcours d'une demande

1. Le formulaire (composant navigateur) envoie un `FormData` à une action serveur (`src/app/actions.ts`).
2. L'action assemble les dépendances réelles et appelle une fonction pure, `traiterDemandeRappel` ou `traiterDemandeDevis` (`src/lib/demandes/traiter.ts`), testée avec des dépendances en mémoire.
3. Le traitement suit toujours cet ordre : piège à robots, validation, disponibilité du jour choisi, Turnstile, limite de 5 demandes par heure et par adresse IP, doublon, enregistrement, e-mails.
4. Une demande enregistrée est un succès pour le client, même si un e-mail ne part pas : l'erreur est journalisée.

Les adresses IP ne sont jamais gardées en clair : seule une empreinte salée (`SEL_IP`) sert de clé au compteur.

### Les photos

- **Images fixes du site** : dans Cloudinary sous `betapro/site/`, déclarées dans `src/content/images.ts`.
- **Réalisations** : dans Cloudinary avec l'étiquette `realisation`. Titre, légende, métier, ordre et état de publication sont rangés dans le contexte de chaque photo. La première photo publiée d'un métier devient sa tuile et l'en-tête de sa page.
- **Photos de démonstration** : marquées `demo`, elles remplissent la galerie avant les vraies photos et disparaissent avec `PHOTOS_DEMO=masquees`.
- **Photos de devis** : envoyées par le navigateur avec une signature du serveur, dans un dossier privé `betapro/demandes/<id>/` (type `authenticated`). Le gérant les voit par des liens signés dans l'e-mail.
- **Images servies** : toujours par Cloudinary (`f_auto`, `q_auto`, tailles adaptées) ; l'optimiseur d'images de Next n'est pas utilisé.

### Le cache

Les pages sont générées à la construction et régénérées au plus toutes les heures (`revalidate = 3600`). La liste des photos est mise en cache une heure avec l'étiquette `photos`, qui permettra de la rafraîchir depuis l'admin. Une erreur de Cloudinary n'est jamais mise en cache.

## Structure

```text
src/
  app/                 routes : (fr)/fr/... et (nl)/nl/..., actions serveur, 404, sitemap, robots
  vues/                une vue par page, partagée entre les deux langues
  components/          en-tête, pied de page, formulaires, galerie, visionneuse...
  content/             textes FR/NL, métiers, images, données de l'entreprise, pages légales
  lib/
    demandes/          types, validation, traitement, dépôt
    photos/            adresses Cloudinary, sélection, liste, signature et envoi
    emails/            modèles et expéditeurs (Brevo ou console)
    anti-spam/         Turnstile et limiteur
    rappel/            jours et moments proposés
    entretien.ts       entretien mensuel
netlify/functions/     fonctions planifiées : entretien mensuel, relance des e-mails
scripts/               chargement des photos de démonstration
e2e/                   parcours Playwright
```

Les deux langues ont chacune leur layout racine. Les adresses sont traduites (`/fr/services/toiture`, `/nl/diensten/dakwerken`) et calculées par `src/lib/routes.ts`.

## Installation

Prérequis : Node.js 24 (voir `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                  # http://localhost:3000
```

Sans clés, le site fonctionne en local : les e-mails s'affichent dans la console, Turnstile utilise les clés de test de Cloudflare, et les demandes sont écrites dans `.data/` (ignoré par git).

Pour charger les images du site et les réalisations de démonstration dans Cloudinary (clés Cloudinary nécessaires dans `.env.local`) :

```bash
node --env-file=.env.local scripts/charger-photos-demo.mts
```

Les photos du dossier deviennent les images fixes du site. Celles du sous-dossier `realisations/` ne servent qu'aux réalisations de démonstration (quatre par métier).

## Tests

```bash
npm test             # tests unitaires et de composants (Vitest)
npx tsc --noEmit     # types
npm run lint         # ESLint
npm run build        # construction, nécessaire avant les parcours
npx playwright install chromium   # une seule fois : le navigateur des parcours
npm run test:e2e     # parcours réels (Playwright, ordinateur et téléphone)
```

Les parcours démarrent le site construit sur le port 3100, vident `.data/` et utilisent les clés de test de Turnstile. Ils ont besoin d'Internet : le widget Turnstile se charge depuis Cloudflare.

## Déploiement (Netlify)

- Netlify reconnaît Next.js et installe son adaptateur. La configuration est dans `netlify.toml` (Node 22, redirection de `/` vers `/nl` ou `/fr` selon la langue du navigateur).
- Les variables d'environnement se saisissent dans Netlify, jamais dans le dépôt. La liste complète, expliquée, est dans `.env.example`. Elles sont lues à la construction : après un changement, relancer un déploiement.
- **Crédits** : l'offre gratuite de Netlify est limitée. Chaque déploiement en coûte ; un changement qui ne touche que la documentation (`docs/`, fichiers `.md`) ne déclenche pas de construction.
- **Branches** : le développement se fait sur `dev`, la production suit `main`.
- **Démo** : laisser `INDEXATION` vide (le site n'est pas indexé) et `PHOTOS_DEMO` vide (la galerie montre les photos de démonstration).
- **Mise en ligne publique** : `INDEXATION=1`, `PHOTOS_DEMO=masquees`, `SITE_URL` = l'adresse définitive, vraies clés Brevo et Turnstile, domaine d'envoi validé dans Brevo. Faire relire les pages légales et retirer leur avertissement (`src/content/legal.ts`).
- **Entretien mensuel** : la fonction `netlify/functions/entretien-mensuel.mts` tourne le 1er de chaque mois. Son journal est visible dans Netlify > Logs > Functions.
- **Relance des e-mails** : la fonction `netlify/functions/relance-emails.mts` tourne toutes les heures et renvoie les e-mails restés en attente.
