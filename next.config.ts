import type { NextConfig } from 'next'
import { adresseAdminDeConstruction } from './src/lib/site'

const developpement = process.env.NODE_ENV !== 'production'

/* La politique de sécurité du contenu, source par source. Cloudflare
   Turnstile (anti-spam des formulaires) charge un script et un cadre ;
   les photos viennent de Cloudinary ; les photos d'un devis partent du
   navigateur vers l'API de Cloudinary. Rien d'autre n'est autorisé. */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${developpement ? " 'unsafe-eval'" : ''} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self'",
  "connect-src 'self' https://api.cloudinary.com",
  'frame-src https://challenges.cloudflare.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const nextConfig: NextConfig = {
  poweredByHeader: false,

  /* Pas de badge Next.js en bas de l'écran pendant le développement : les
     erreurs de compilation et d'exécution s'affichent toujours. */
  devIndicators: false,

  /* Le nom du compte Cloudinary est public (il figure dans chaque adresse
     d'image) : il est aussi fourni aux composants du navigateur.
     ESPACE_ADMIN : Netlify donne CONTEXT pendant la construction, et la
     valeur est figée dans le code construit. En local et sur les aperçus,
     l'admin travaille donc dans l'espace d'essai.
     URL_ADMIN : l'adresse des liens de connexion et de coupure, figée de
     même ; sur un aperçu, celle de l'aperçu (voir src/lib/site.ts). Les
     valeurs sont toujours des chaînes. */
  env: {
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    ESPACE_ADMIN: process.env.ESPACE_ADMIN || (process.env.CONTEXT === 'production' ? 'production' : 'essai'),
    URL_ADMIN: adresseAdminDeConstruction(process.env) || '',
  },

  /* Les photos sont déjà optimisées par Cloudinary (f_auto, q_auto) :
     l'optimiseur de Next, payant chez Netlify, n'est pas utilisé. */
  images: { unoptimized: true },

  /* Deux layouts racine, (fr) et (nl) : la page 404 des adresses inconnues
     est composée à part, dans src/app/global-not-found.tsx. */
  experimental: { globalNotFound: true },

  /* Les fichiers CSS passent par Tailwind sous Turbopack. */
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },

  async headers() {
    return [
      /* L'admin ne doit jamais apparaître dans un moteur de recherche, ni
         rester relié à la page d'un autre site qui l'aurait ouvert. */
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: CSP },
          /* Toujours en https, pendant un an après chaque visite. Netlify
             l'envoie déjà pour netlify.app, pas pour un domaine à nous. */
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ],
      },
    ]
  },

  /* En ligne, Netlify envoie la racine vers /nl ou /fr selon la langue du
     navigateur (netlify.toml). Cette règle couvre le serveur local. */
  async redirects() {
    return [{ source: '/', destination: '/fr', permanent: false }]
  },
}

export default nextConfig
