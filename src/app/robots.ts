import type { MetadataRoute } from 'next'
import { urlSite } from '@/lib/site'

/* Tant que INDEXATION ne vaut pas « 1 » (démo, préproduction), les
   moteurs de recherche n'ont accès à rien. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.INDEXATION !== '1') return { rules: { userAgent: '*', disallow: '/' } }
  return { rules: { userAgent: '*', allow: '/', disallow: '/admin' }, sitemap: `${urlSite()}/sitemap.xml` }
}
