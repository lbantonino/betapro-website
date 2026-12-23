import { createHash } from 'node:crypto'
import type { StockageJson } from '@/lib/stockage'
import { partiesBruxelles } from '@/lib/temps'

export interface Limiteur {
  autoriser(ip: string | null, maintenant: Date): Promise<boolean>
}

export interface Plafond {
  autoriser(maintenant: Date): Promise<boolean>
}

/* Une connexion IPv6 dispose de milliards d'adresses : en changer à chaque
   demande passerait sous la limite. C'est donc son réseau (/64, les quatre
   premiers groupes) qui compte, pas l'adresse. */
function connexion(ip: string): string {
  if (!ip.includes(':')) return ip
  const ipv4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)
  if (ipv4) return ipv4[1]
  const [debut, fin] = ip.toLowerCase().split('::')
  const groupes = debut.split(':').filter(Boolean)
  /* « :: » remplace autant de groupes nuls qu'il en manque pour arriver à huit. */
  if (fin !== undefined) {
    const suite = fin.split(':').filter(Boolean)
    while (groupes.length + suite.length < 8) groupes.push('0')
    groupes.push(...suite)
  }
  return groupes.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')
}

/* Au plus `maxParHeure` demandes par heure et par adresse IP. L'adresse
   n'est jamais gardée en clair : seule une empreinte salée sert de clé.
   Chaque demande prend une place numérotée, qu'un seul appel peut prendre :
   cent demandes envoyées au même instant ne passent pas plus que cinq. */
export function limiteur(s: StockageJson, sel: string, maxParHeure = 5): Limiteur {
  return {
    async autoriser(ip, maintenant) {
      const p = partiesBruxelles(maintenant)
      const heure = `${p.date.replaceAll('-', '')}${String(p.heure).padStart(2, '0')}`
      const empreinte = createHash('sha256')
        .update(sel + (ip === null ? 'inconnue' : connexion(ip)))
        .digest('hex')
        .slice(0, 16)
      for (let place = 1; place <= maxParHeure; place++) {
        if (await s.ecrireSiAbsent(`limites/${heure}/${empreinte}-${place}`, 1)) return true
      }
      return false
    },
  }
}

/* Au plus `max` fois par jour (heure de Bruxelles), tout le monde confondu :
   la dernière barrière d'un quota partagé (Cloudinary, Brevo), quand l'abus
   vient de nombreuses adresses. Le « j » range le compteur après toutes les
   heures du jour : l'entretien ne l'efface que le lendemain. */
export function plafondDuJour(s: StockageJson, nom: string, max: number): Plafond {
  return {
    async autoriser(maintenant) {
      const prefixe = `limites/${partiesBruxelles(maintenant).date.replaceAll('-', '')}j/${nom}-`
      const prises = (await s.lister(prefixe)).length
      for (let place = prises + 1; place <= max; place++) {
        if (await s.ecrireSiAbsent(`${prefixe}${place}`, 1)) return true
      }
      return false
    },
  }
}
