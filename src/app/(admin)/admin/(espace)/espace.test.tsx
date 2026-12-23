// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LayoutEspace from './layout'

const { exigerSession, deconnecter } = vi.hoisted(() => ({ exigerSession: vi.fn(), deconnecter: vi.fn() }))
vi.mock('@/lib/admin/serveur', () => ({ exigerSession }))
vi.mock('../actions-acces', () => ({ deconnecterAction: deconnecter }))
vi.mock('next/navigation', () => ({ usePathname: () => '/admin', useSearchParams: () => new URLSearchParams() }))

const ADMIN = join(process.cwd(), 'src/app/(admin)/admin')
const PAGES = readdirSync(ADMIN, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('page.tsx'))
  .sort()

describe("l'espace de l'admin", () => {
  it('sans session, rien ne s’affiche : le renvoi vers la connexion passe', async () => {
    exigerSession.mockRejectedValueOnce(new Error('NEXT_REDIRECT'))
    await expect(LayoutEspace({ children: 'Contenu' })).rejects.toThrow('NEXT_REDIRECT')
  })

  it('avec une session, la colonne dit qui est connecté, à côté de l’écran', async () => {
    exigerSession.mockResolvedValueOnce({ personne: { prenom: 'Salvatore', email: 'client@essai.test', role: 'client' } })
    render(await LayoutEspace({ children: <h1>Écran</h1> }))
    expect(screen.getByRole('navigation', { name: "Navigation de l'admin" })).toBeInTheDocument()
    expect(screen.getByText('client@essai.test')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Écran' }).closest('#contenu')).not.toBeNull()
  })

  /* Next ne relance pas ce gabarit d'une page à l'autre : il ne garde donc
     pas l'espace à lui seul, chaque page vérifie la session elle-même. */
  it.each(PAGES.filter((f) => f.startsWith('(espace)')))('%s exige la session, ou ne montre rien', (f) => {
    const source = readFileSync(join(ADMIN, f), 'utf8')
    expect(/^ {2}(const session = )?await exigerSession\(\)$/m.test(source) || !/\breturn\b/.test(source)).toBe(true)
  })

  it('hors de l’espace, seulement les trois écrans de connexion', () => {
    expect(PAGES.filter((f) => !f.startsWith('(espace)'))).toEqual(['connexion/page.tsx', 'couper/page.tsx', 'lien/page.tsx'])
  })
})
