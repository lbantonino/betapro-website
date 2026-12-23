// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { retourVers, type Retour } from '@/lib/admin/ecrans'
import type { Photo } from '@/lib/photos/types'
import { FicheRealisation, type ActionsFiche } from './FicheRealisation'

const push = vi.fn()
const refresh = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }))

const PHOTO: Photo = {
  publicId: 'betapro/realisations/cuisine',
  largeur: 2000,
  hauteur: 1500,
  titre: { fr: 'Cuisine ouverte', nl: 'Open keuken' },
  legende: { fr: 'Murs abattus.', nl: 'Muren weggebroken.' },
  metier: 'renovation-complete',
  publiee: true,
  ordre: 1,
  demo: false,
  creeeLe: '2026-12-01T10:00:00.000Z',
  corbeilleLe: null,
  nlAVerifier: false,
  surRealisations: true,
  surService: true,
}

const MAINTENANT = new Date('2026-12-18T10:00:00.000Z')

function rendre(
  sur: Partial<Photo> = {},
  quota = false,
  actions: Partial<ActionsFiche> = {},
  {
    demoVisibles = true,
    fondDe = [],
    gardee = false,
    retour = retourVers('realisations', 'menu'),
  }: { demoVisibles?: boolean; fondDe?: string[]; gardee?: boolean; retour?: Retour } = {},
) {
  const a: ActionsFiche = {
    modifier: vi.fn(async () => ({ etat: 'ok' as const })),
    changerPublication: vi.fn(async () => ({ etat: 'ok' as const })),
    corbeille: vi.fn(async () => ({ etat: 'ok' as const })),
    restaurer: vi.fn(async () => ({ etat: 'ok' as const })),
    ...actions,
  }
  render(
    <FicheRealisation
      retour={retour}
      photo={{ ...PHOTO, ...sur }}
      nom="cuisine"
      traductionEpuisee={quota}
      actions={a}
      demoVisibles={demoVisibles}
      maintenant={MAINTENANT}
      fondDe={fondDe}
      gardee={gardee}
    />,
  )
  return a
}

beforeEach(() => vi.clearAllMocks())

describe('FicheRealisation', () => {
  it('dit où la photo sert aussi de fond', () => {
    rendre({}, false, {}, { fondDe: ['Contact', 'Héros « Bâtir »'] })
    expect(screen.getByText('Cette photo sert aussi de fond : Contact, Héros « Bâtir ».')).toBeVisible()
  })

  it('ne dit rien quand la photo ne sert pas de fond', () => {
    rendre()
    expect(screen.queryByText(/sert aussi de fond/)).toBeNull()
  })

  it('affiche les champs remplis et « Traduit automatiquement »', () => {
    rendre()
    expect((screen.getByLabelText('Titre') as HTMLInputElement).value).toBe('Cuisine ouverte')
    expect((screen.getByLabelText('Titre en néerlandais') as HTMLInputElement).value).toBe('Open keuken')
    expect(screen.getByText('Traduit automatiquement')).toBeTruthy()
    expect(screen.queryByText(/La traduction n'a pas répondu/)).toBeNull()
  })

  it('affiche « Traduction à vérifier » quand le néerlandais vient d’une panne', () => {
    rendre({ nlAVerifier: true })
    expect(screen.getByText('Traduction à vérifier')).toBeTruthy()
    expect(screen.queryByText('Traduit automatiquement')).toBeNull()
    expect(screen.getByText(/La traduction n'a pas répondu/)).toBeTruthy()
  })

  it('dit quand la traduction automatique est épuisée', () => {
    rendre({}, true)
    expect(
      screen.getByText("La traduction automatique n'est plus disponible : écrivez aussi le texte en néerlandais."),
    ).toBeTruthy()
  })

  it('montre « Démo » pour une photo de démonstration', () => {
    rendre({ demo: true })
    expect(screen.getByText('Démo')).toBeTruthy()
  })

  it('enregistre les champs modifiés puis rafraîchit', async () => {
    const user = userEvent.setup()
    const a = rendre()
    await user.clear(screen.getByLabelText('Titre'))
    await user.type(screen.getByLabelText('Titre'), 'Cuisine neuve')
    await user.selectOptions(screen.getByLabelText('Métier'), 'carrelage')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(a.modifier).toHaveBeenCalledWith('cuisine', {
      metier: 'carrelage',
      titreFr: 'Cuisine neuve',
      legendeFr: 'Murs abattus.',
      titreNl: 'Open keuken',
      legendeNl: 'Muren weggebroken.',
      surRealisations: true,
      surService: true,
    })
    expect(await screen.findByText("Enregistré. Sur le site en moins d'une minute.")).toBeTruthy()
    expect(refresh).toHaveBeenCalled()
  })

  it.each([
    ['texte_manquant', 'Ajoutez un titre.'],
    ['texte_trop_long', 'Ce texte est trop long.'],
    ['nl_manquant', 'Écrivez aussi le texte en néerlandais.'],
    ['introuvable', "Cette photo n'existe plus."],
    ['position_invalide', 'Un problème est survenu. Réessayez dans un instant.'],
  ] as const)('traduit le refus « %s »', async (raison, message) => {
    const user = userEvent.setup()
    rendre({}, false, { modifier: vi.fn(async () => ({ etat: 'refuse' as const, raison })) })
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect((await screen.findByRole('alert')).textContent).toBe(message)
  })

  it('garde la saisie et propose de se reconnecter quand la session a expiré', async () => {
    const user = userEvent.setup()
    rendre({}, false, { modifier: vi.fn(async () => ({ etat: 'session_expiree' as const })) })
    await user.type(screen.getByLabelText('Titre'), ' bis')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Votre session a expiré.')
    expect(screen.getByRole('link', { name: 'Reconnectez-vous.' }).getAttribute('href')).toBe('/admin/connexion')
    expect((screen.getByLabelText('Titre') as HTMLInputElement).value).toBe('Cuisine ouverte bis')
  })

  it('une erreur technique ne vide rien et propose de réessayer', async () => {
    const user = userEvent.setup()
    rendre({}, false, { modifier: vi.fn(async () => ({ etat: 'erreur_technique' as const })) })
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Un problème est survenu. Réessayez dans un instant.')
  })

  it('« Masquer du site » devient « Publier sur le site » après l’action', async () => {
    const user = userEvent.setup()
    const a = rendre()
    expect(screen.getByText('Publiée')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Masquer du site' }))
    expect(a.changerPublication).toHaveBeenCalledWith('cuisine', false)
    expect(await screen.findByRole('button', { name: 'Publier sur le site' })).toBeTruthy()
    expect(screen.getByText('Masquée du site')).toBeTruthy()
  })

  it('« Masquer du site » garde ce qui est tapé et pas encore enregistré, et reprend ce que le serveur a changé', async () => {
    const user = userEvent.setup()
    const actions = { modifier: vi.fn(), changerPublication: vi.fn(async () => ({ etat: 'ok' as const })), corbeille: vi.fn(), restaurer: vi.fn() }
    const fiche = (photo: Photo) => (
      <FicheRealisation retour={retourVers('realisations', 'menu')} photo={photo} nom="cuisine" traductionEpuisee={false} actions={actions} demoVisibles maintenant={MAINTENANT} fondDe={[]} gardee={false} />
    )
    const { rerender } = render(fiche(PHOTO))
    await user.clear(screen.getByLabelText('Titre'))
    await user.type(screen.getByLabelText('Titre'), 'Cuisine neuve')
    await user.selectOptions(screen.getByLabelText('Métier'), 'carrelage')
    await user.click(screen.getByRole('button', { name: 'Masquer du site' }))

    /* Le site relu par Next après l'action : la photo est masquée, et la traduction, corrigée ailleurs entre-temps. */
    rerender(fiche({ ...PHOTO, publiee: false, titre: { fr: 'Cuisine ouverte', nl: 'Open leefkeuken' } }))
    expect(screen.getByRole('button', { name: 'Publier sur le site' })).toBeVisible()
    expect(screen.getByLabelText('Titre')).toHaveValue('Cuisine neuve')
    expect(screen.getByLabelText('Métier')).toHaveValue('carrelage')
    expect(screen.getByLabelText('Titre en néerlandais')).toHaveValue('Open leefkeuken')
  })

  it('la confirmation de suppression se ferme avec « Annuler »', async () => {
    const user = userEvent.setup()
    const a = rendre()
    await user.click(screen.getByRole('button', { name: 'Supprimer' }))
    expect(screen.getByText('Supprimer cette photo ?')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByText('Supprimer cette photo ?')).toBeNull()
    expect(a.corbeille).not.toHaveBeenCalled()
  })

  it('le second « Supprimer » met à la corbeille puis relit la page', async () => {
    const user = userEvent.setup()
    const a = rendre()
    await user.click(screen.getByRole('button', { name: 'Supprimer' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    expect(a.corbeille).toHaveBeenCalledWith('cuisine')
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(push).not.toHaveBeenCalled()
  })

  it('l’en-tête ramène à l’écran d’où l’on vient', () => {
    rendre({}, false, {}, { retour: retourVers('services/toiture', 'menu') })
    expect(screen.getByRole('link', { name: 'Toiture' })).toHaveAttribute('href', '/admin/site/services/toiture')
  })

  it('à la corbeille, le bouton de retour suit la page d’origine', () => {
    rendre({ corbeilleLe: '2026-12-10T10:00:00.000Z' }, false, {}, { retour: retourVers('services/toiture', 'menu') })
    expect(screen.getByRole('link', { name: 'Retour : Toiture' })).toHaveAttribute('href', '/admin/site/services/toiture')
  })

  it('une photo à la corbeille montre l’écran de la corbeille', () => {
    rendre({ corbeilleLe: '2026-12-10T10:00:00.000Z' })
    expect(screen.getByText('Photo mise à la corbeille')).toBeTruthy()
    expect(screen.getByText("Elle n'est plus sur le site. Vous pouvez la restaurer pendant 30 jours.")).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Retour : Réalisations' }).getAttribute('href')).toBe('/admin/site/realisations')
    expect(screen.queryByText('Modifier la réalisation')).toBeNull()
  })

  it('à la corbeille et encore en fond : l’écran le dit, avec les noms', () => {
    rendre({ corbeilleLe: '2026-12-10T10:00:00.000Z' }, false, {}, { fondDe: ['Contact', 'Accueil'], gardee: true })
    expect(screen.getByText(/Elle n'est plus dans vos réalisations, mais elle sert encore de fond : Contact, Accueil\./)).toBeTruthy()
    expect(screen.queryByText(/Elle n'est plus sur le site/)).toBeNull()
    expect(screen.getByText("Gardée tant qu'elle sert de fond")).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Restaurer' })).toBeTruthy()
    expect(screen.queryByText(/Vous pouvez la restaurer pendant 30 jours/)).toBeNull()
  })

  it('passé 30 jours et gardée en fond : « Gardée », jamais « Ne peut plus être restaurée »', () => {
    rendre({ corbeilleLe: '2026-11-18T10:00:00.000Z' }, false, {}, { fondDe: ['Contact'], gardee: true })
    expect(screen.getByText("Gardée tant qu'elle sert de fond")).toBeTruthy()
    expect(screen.queryByText('Ne peut plus être restaurée.')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Restaurer' })).toBeNull()
  })

  it('gardée comme « photo d’avant » seulement : libellé gardé, texte habituel', () => {
    rendre({ corbeilleLe: '2026-11-18T10:00:00.000Z' }, false, {}, { gardee: true })
    expect(screen.getByText("Gardée tant qu'elle sert de fond")).toBeTruthy()
    expect(screen.getByText("Elle n'est plus sur le site.")).toBeTruthy()
  })

  it('la confirmation de suppression dit que la photo reste en fond', async () => {
    const user = userEvent.setup()
    rendre({}, false, {}, { fondDe: ['Contact', 'Accueil'] })
    await user.click(screen.getByRole('button', { name: 'Supprimer' }))
    const dialogue = within(screen.getByRole('alertdialog'))
    expect(dialogue.getByText(/Elle quitte vos réalisations tout de suite, mais reste en fond : Contact, Accueil\./)).toBeTruthy()
    expect(dialogue.queryByText(/quitte le site tout de suite/)).toBeNull()
  })

  it('« Restaurer » appelle l’action puis relit la page', async () => {
    const user = userEvent.setup()
    const a = rendre({ corbeilleLe: '2026-12-10T10:00:00.000Z' })
    await user.click(screen.getByRole('button', { name: 'Restaurer' }))
    expect(a.restaurer).toHaveBeenCalledWith('cuisine')
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('après 30 jours à la corbeille, plus de « Restaurer » : la photo ne peut plus être restaurée', () => {
    rendre({ corbeilleLe: '2026-11-18T10:00:00.000Z' })
    expect(screen.getByText('Photo mise à la corbeille')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Restaurer' })).toBeNull()
    expect(screen.getByText('Ne peut plus être restaurée.')).toBeTruthy()
    expect(screen.queryByText(/Vous pouvez la restaurer pendant 30 jours/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Retour : Réalisations' })).toBeTruthy()
  })

  it('une démo publiée, alors que les démos sont masquées du site, n’est pas dite « Publiée »', () => {
    rendre({ demo: true }, false, {}, { demoVisibles: false })
    expect(screen.queryByText('Publiée')).toBeNull()
    expect(screen.getByText('Masquée du site')).toBeTruthy()
    expect(screen.getByText("Les photos de démo ne sont plus affichées sur le site.")).toBeTruthy()
  })

  it('une démo publiée, démos affichées : « Publiée »', () => {
    rendre({ demo: true })
    expect(screen.getByText('Publiée')).toBeTruthy()
    expect(screen.queryByText("Les photos de démo ne sont plus affichées sur le site.")).toBeNull()
  })

  it('« Restaurer » dit quand la photo n’existe plus (refus du serveur)', async () => {
    const user = userEvent.setup()
    rendre({ corbeilleLe: '2026-11-25T10:00:00.000Z' }, false, {
      restaurer: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'introuvable' as const })),
    })
    await user.click(screen.getByRole('button', { name: 'Restaurer' }))
    expect((await screen.findByRole('alert')).textContent).toBe("Cette photo n'existe plus.")
    expect(refresh).not.toHaveBeenCalled()
  })

  describe('destination', () => {
    it('montre les cases avec l’état de la photo, et le nom du métier', () => {
      rendre({ surRealisations: false, surService: true, metier: 'toiture' })
      expect((screen.getByLabelText('Page Réalisations') as HTMLInputElement).checked).toBe(false)
      expect((screen.getByLabelText('Page du service « Toiture »') as HTMLInputElement).checked).toBe(true)
      expect(screen.getByText('La galerie apparaît dès 4 photos.')).toBeTruthy()
      expect(screen.getByText('La section « Nos réalisations en Toiture » apparaît dès 3 photos.')).toBeTruthy()
    })

    it('envoie les cases avec « Enregistrer »', async () => {
      const user = userEvent.setup()
      const a = rendre({ surRealisations: false, surService: true })
      await user.click(screen.getByLabelText('Page Réalisations'))
      await user.click(screen.getByLabelText(/^Page du service/))
      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
      expect(a.modifier).toHaveBeenCalledWith('cuisine', expect.objectContaining({ surRealisations: true, surService: false }))
    })

    it('un refus « destination_manquante » affiche le message', async () => {
      const user = userEvent.setup()
      rendre({}, false, { modifier: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'destination_manquante' as const })) })
      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
      expect((await screen.findByRole('alert')).textContent).toBe('Cochez au moins un endroit où montrer la photo.')
    })

    it('après un enregistrement réussi, une erreur de destination efface « Enregistré »', async () => {
      const user = userEvent.setup()
      rendre()
      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
      expect(await screen.findByText("Enregistré. Sur le site en moins d'une minute.")).toBeTruthy()
      await user.click(screen.getByLabelText('Page Réalisations'))
      await user.click(screen.getByLabelText(/^Page du service/))
      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
      expect((await screen.findByRole('alert')).textContent).toBe('Cochez au moins un endroit où montrer la photo.')
      expect(screen.queryByText("Enregistré. Sur le site en moins d'une minute.")).toBeNull()
    })

    it('décocher les deux bloque l’envoi avec le message', async () => {
      const user = userEvent.setup()
      const a = rendre()
      await user.click(screen.getByLabelText('Page Réalisations'))
      await user.click(screen.getByLabelText(/^Page du service/))
      await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
      expect((await screen.findByRole('alert')).textContent).toBe('Cochez au moins un endroit où montrer la photo.')
      expect(a.modifier).not.toHaveBeenCalled()
    })
  })
})
