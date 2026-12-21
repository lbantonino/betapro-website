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

## Admin

Un espace privé, pensé d'abord pour le téléphone, permet au client de gérer ses photos sans toucher au code. Aucun lien du site public n'y mène, `robots.txt` l'interdit et chaque page porte `noindex, nofollow` (en-tête `X-Robots-Tag` compris).

| Adresse | Rôle |
| --- | --- |
| `/admin` | accueil : le menu et la déconnexion |
| `/admin/connexion` | demande du lien de connexion |
| `/admin/ajouter` | publier de nouvelles réalisations |
| `/admin/realisations` | liste, ordre, fiche, masquer, corbeille et « Restaurer » |
| `/admin/photos` | les 15 photos fixes du site, avec « Revenir à la photo d'avant » |
| `/admin/coordonnees` | téléphone, WhatsApp, e-mail affiché, adresse et horaires |

### Qui peut entrer

Deux personnes, définies par quatre variables d'environnement : `ADMIN_CLIENT_EMAIL` et `ADMIN_CLIENT_PRENOM` (le client), `ADMIN_DEV_EMAIL` et `ADMIN_DEV_PRENOM` (le développeur). Les adresses sont comparées en minuscules, sans espaces autour. Sans adresse ou sans prénom, la personne est ignorée. Les alertes de connexion et de quota partent vers l'adresse du développeur.

### Sécurité

- Pas de mot de passe : un lien arrive par e-mail. Il est valable **15 minutes** et ne sert **qu'une fois**. L'ouvrir ne fait rien, seul le bouton « Me connecter » ouvre la session.
- La session dure **30 jours** depuis la connexion, sans prolongation (cookie `betapro_admin`, `HttpOnly`, limité à `/admin`). Le serveur ne garde que l'empreinte des jetons et des sessions.
- À chaque connexion, le développeur reçoit un e-mail d'alerte avec un lien « Déconnecter tous les appareils », valable **7 jours**, à usage unique.
- **Couper et verrouiller** : « Déconnecter tous les appareils » (dans l'admin ou depuis l'e-mail) efface toutes les sessions et bloque les liens de l'adresse du client. Le développeur garde son accès et seul lui voit « Rouvrir l'accès », à utiliser quand le client a sécurisé sa boîte e-mail.
- Une demande de lien est limitée à 5 par heure et par adresse IP, 3 par heure et par adresse e-mail. Le message de réponse est le même pour toute adresse.
- **Adresse des liens** : les liens des e-mails (connexion, « Déconnecter tous les appareils ») partent de l'adresse du déploiement qui les envoie, jamais de l'en-tête `Host` de la requête. Elle est figée à la construction dans `next.config.ts` (`URL_ADMIN`, lue par `urlAdmin()` de `src/lib/site.ts`) : en production `SITE_URL`, sinon `URL` ; sur un aperçu ou une branche Netlify `DEPLOY_PRIME_URL`, l'adresse de ce déploiement ; en local `SITE_URL` (ou `http://localhost:3000`). À l'exécution, Netlify ne donne que `URL`, l'adresse principale : sans cela, un lien demandé sur un aperçu mènerait à la production, qui ne connaît pas le jeton rangé dans le magasin d'essai.

### Espace d'essai

En local et sur les aperçus Netlify, l'admin écrit dans un espace séparé : dossiers Cloudinary `essai/betapro/realisations` et `essai/betapro/site`, étiquette `essai-realisation`, magasin `admin-essai`. En production, il écrit dans `betapro/realisations`, `betapro/site`, l'étiquette `realisation` et le magasin `admin`. Seule la valeur `ESPACE_ADMIN=production` ouvre la production ; vide, l'espace est déduit (production seulement sur le site en ligne). Les photos par défaut (`IMAGES`, dans `betapro/site`) servent aux deux espaces.

**Ne jamais définir `ESPACE_ADMIN=production` pour tous les contextes de Netlify** : les aperçus et les branches écriraient alors sur le vrai site (photos masquées, supprimées ou remplacées pour de bon). Le laisser vide suffit ; s'il faut le fixer, le limiter au contexte « Production ».

Pour remplir l'espace d'essai avec les réalisations de démonstration, sans recharger les photos fixes :

```bash
node --env-file=.env.local scripts/charger-photos-demo.mts --essai
```

### Traduction et quota

Le français est traduit en néerlandais par DeepL, côté serveur seulement (`DEEPL_API_KEY`, clé du compte gratuit, qui se termine par `:fx`). Sans clé, le néerlandais reprend le français et la fiche affiche « Traduction à vérifier ». Un e-mail part vers le développeur à **90 %** du quota, une seule fois. Quand le quota est épuisé, les champs néerlandais deviennent visibles et obligatoires. Cet état est **définitif** : après un passage à une offre payante, supprimer la clé `traduction/etat` du magasin de l'admin pour le lever, avec la CLI de Netlify, depuis le dossier lié au site (`netlify link`) :

```bash
netlify blobs:delete admin traduction/etat        # production
netlify blobs:delete admin-essai traduction/etat  # espace d'essai
```

Vérifier d'abord la syntaxe avec `netlify blobs:delete --help` (elle dépend de la version de la CLI). En local, supprimer le fichier `.data/admin-essai/traduction/etat.json`.

Une panne de DeepL (clé fausse, service indisponible, délai dépassé) est notée dans le journal du serveur avec son seul statut HTTP, jamais la clé ni les textes.

### Entretien mensuel

La fonction `netlify/functions/entretien-mensuel.mts` tourne le 1er de chaque mois et efface :

- les réalisations restées plus de 30 jours dans la corbeille (« Restaurer » est possible pendant ces 30 jours) ;
- les photos fixes remplacées il y a plus de 30 jours (« Revenir à la photo d'avant » est possible pendant ces 30 jours) ;
- les sessions et les jetons expirés.

Une photo encore citée dans `IMAGES` n'est jamais effacée de Cloudinary (`heros` et `constructionNeuve` partagent le même fichier). Avant tout effacement, l'identifiant doit être directement dans le dossier attendu (`betapro/site` pour les photos fixes, `betapro/realisations` pour les réalisations) : sinon rien n'est effacé et le journal le note.

**Budget de temps** : Netlify coupe une fonction planifiée au bout de 30 secondes. Les réalisations sont effacées par lots de 100, et passé **20 secondes** le ménage s'arrête : le reste attend le mois suivant, mais les compteurs anti-abus sont vidés et le point mensuel part quand même. Le journal le signale (« budget de temps atteint »).

**« Run now » agit sur la production** : la fonction travaille toujours dans l'espace de production (magasins `admin`, `demandes` et `limites`, dossiers Cloudinary `betapro/…`), même lancée avec « Run now » depuis un aperçu ou une branche. Les magasins Netlify Blobs sont communs à tous les déploiements du site. Ne la lancer à la main qu'en le sachant.

### Admin v2

- **Destination des réalisations** : à chaque réalisation, on choisit où elle s'affiche, dans la galerie et/ou dans la section du service. Une réalisation ancienne, sans choix, reste visible partout.
- **Choisir parmi mes photos** : une photo déjà publiée dans les réalisations peut devenir photo de fond d'un emplacement, sans nouvel envoi. Elle n'est jamais effacée tant qu'un emplacement l'utilise.
- **15 emplacements** : les photos fixes du site sont désormais 15, dont le haut de la page Réalisations.
- **Mes coordonnées** (`/admin/coordonnees`) : téléphone, WhatsApp, e-mail affiché, adresse et horaires se changent depuis l'admin et le site les montre partout en moins d'une minute (étiquette de cache `coordonnees`). Seuls les numéros belges sont acceptés. Les horaires en néerlandais se traduisent seuls (DeepL) et restent « à vérifier » tant qu'ils n'ont pas été relus. Tant que rien n'est enregistré, le site garde les valeurs par défaut de `src/content/entreprise.ts`.
- **L'adresse qui reçoit les demandes de devis** n'est pas celle affichée : elle reste une variable d'environnement Netlify.

### Avant la mise en ligne

- `BREVO_API_KEY` **doit** être renseignée : sans elle, le lien de connexion est écrit dans les journaux de la fonction au lieu d'être envoyé.
- `TURNSTILE_SECRET_KEY` **doit** être renseignée avec la vraie clé : la clé de test de Cloudflare laisse tout passer.
- Ajouter aussi `ADMIN_CLIENT_EMAIL`, `ADMIN_CLIENT_PRENOM`, `ADMIN_DEV_EMAIL`, `ADMIN_DEV_PRENOM` et `DEEPL_API_KEY`, puis relancer un déploiement.
- Après le déploiement, vérifier l'en-tête : `curl -I https://<site>/admin/connexion` doit montrer `x-robots-tag: noindex, nofollow`.
- Sur iPhone, ouvrir le lien de connexion dans Safari plutôt que dans le navigateur intégré de l'application Outlook : ses cookies sont séparés, la session s'y ouvrirait au mauvais endroit.

## Tests

```bash
npm test             # tests unitaires et de composants (Vitest)
npx tsc --noEmit     # types
npm run lint         # ESLint
npm run build        # construction, nécessaire avant les parcours
npx playwright install chromium   # une seule fois : le navigateur des parcours
npm run test:e2e     # parcours réels (Playwright, ordinateur et téléphone)
```

Les parcours démarrent le site construit sur le port 3100, vident `.data/` et utilisent les clés de test de Turnstile. Les parcours de l'admin (`e2e/admin.spec.ts`) utilisent des identités d'essai (`client@essai.test`, `dev@essai.test`) : `npm run build`, puis `npx playwright test e2e/admin.spec.ts`. Celui qui publie une photo n'a lieu que si les clés Cloudinary sont dans `.env.local` ; il écrit dans `essai/…` et efface sa photo à la fin. Il est sauté si le site construit n'écrit pas dans l'espace d'essai (`ESPACE_ADMIN=production`). Ils ont besoin d'Internet : le widget Turnstile se charge depuis Cloudflare.

## Déploiement (Netlify)

- Netlify reconnaît Next.js et installe son adaptateur. La configuration est dans `netlify.toml` (Node 22, redirection de `/` vers `/nl` ou `/fr` selon la langue du navigateur).
- Les variables d'environnement se saisissent dans Netlify, jamais dans le dépôt. La liste complète, expliquée, est dans `.env.example`. Elles sont lues à la construction : après un changement, relancer un déploiement.
- **Crédits** : l'offre gratuite de Netlify est limitée. Chaque déploiement en coûte ; un changement qui ne touche que la documentation (`docs/`, fichiers `.md`) ne déclenche pas de construction.
- **Branches** : le développement se fait sur `dev`, la production suit `main`.
- **Démo** : laisser `INDEXATION` vide (le site n'est pas indexé) et `PHOTOS_DEMO` vide (la galerie montre les photos de démonstration).
- **Mise en ligne publique** : `INDEXATION=1`, `PHOTOS_DEMO=masquees`, `SITE_URL` = l'adresse définitive, vraies clés Brevo et Turnstile, domaine d'envoi validé dans Brevo. Faire relire les pages légales et retirer leur avertissement (`src/content/legal.ts`).
- **Entretien mensuel** : la fonction `netlify/functions/entretien-mensuel.mts` tourne le 1er de chaque mois. Son journal est visible dans Netlify > Logs > Functions.
- **Relance des e-mails** : la fonction `netlify/functions/relance-emails.mts` tourne toutes les heures et renvoie les e-mails restés en attente.
