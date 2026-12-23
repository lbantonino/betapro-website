import { defineConfig, devices } from '@playwright/test'

/* Les parcours réels, sur le site construit (`npm run build` d'abord).
   Clés Turnstile de test de Cloudflare, sans clé Brevo : les e-mails
   s'affichent dans la console du serveur. Les demandes sont écrites
   dans .data/, vidé avant chaque passage. */
const PORT = 3100

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/preparation.ts',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, locale: 'fr-BE' },
  projects: [
    { name: 'ordinateur', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'telephone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/fr`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      SITE_URL: `http://localhost:${PORT}`,
      BREVO_API_KEY: '',
      TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
      /* L'admin : des identités d'essai, jamais de vraies adresses. Une variable
         du processus passe avant .env.local dans Next. */
      ADMIN_CLIENT_EMAIL: 'client@essai.test',
      ADMIN_CLIENT_PRENOM: 'Salvatore',
      ADMIN_DEV_EMAIL: 'dev@essai.test',
      ADMIN_DEV_PRENOM: 'Antonino',
      DEEPL_API_KEY: '',
    },
  },
})
