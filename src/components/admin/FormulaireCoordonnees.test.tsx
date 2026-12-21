// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { retourVers, type Retour as RetourEcran } from '@/lib/admin/ecrans'
import type { ResultatCoordonnees, SaisieCoordonnees } from '@/lib/coordonnees/enregistrer'
import { FormulaireCoordonnees, type Actuelles } from './FormulaireCoordonnees'

type Retour = ResultatCoordonnees | { etat: 'session_expiree' } | { etat: 'erreur_technique' }

const actuelles = (sur: Partial<Actuelles> = {}): Actuelles => ({
  ...COORDONNEES_PAR_DEFAUT,
  horairesNlAVerifier: false,
  ...sur,
})

let enregistrer: ReturnType<typeof vi.fn<(s: SaisieCoordonnees) => Promise<Retour>>>
beforeEach(() => {
  enregistrer = vi.fn(async () => ({ etat: 'ok' as const }))
})

function rendre(a: Actuelles = actuelles(), traductionEpuisee = false, retour: RetourEcran = retourVers('menu', 'menu')) {
  return render(<FormulaireCoordonnees actuelles={a} traductionEpuisee={traductionEpuisee} enregistrer={enregistrer} retour={retour} />)
}
const bouton = () => screen.getByRole('button', { name: 'Enregistrer' })

describe('FormulaireCoordonnees', () => {
  it('le lien de retour s’appelle « Menu » et mène au menu', () => {
    rendre()
    expect(screen.getByRole('link', { name: 'Menu' })).toHaveAttribute('href', '/admin')
  })

  it('ouvert depuis l’écran Contact, le retour y ramène', () => {
    rendre(actuelles(), false, retourVers('contact', 'menu'))
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/admin/site/contact')
  })

  it('montre les valeurs actuelles, numéros à la belge, et les textes d’aide', () => {
    rendre()
    expect(screen.getByLabelText('Téléphone')).toHaveValue('+32 477 49 24 22')
    expect(screen.getByLabelText('Même numéro que le téléphone')).toBeChecked()
    expect(screen.queryByLabelText('WhatsApp')).toBeNull()
    expect(screen.getByLabelText('E-mail affiché')).toHaveValue('betaprosrl@hotmail.com')
    expect(screen.getByText("C'est l'adresse affichée sur le site. Vos demandes de devis arrivent toujours à la même adresse qu'aujourd'hui.")).toBeInTheDocument()
    expect(screen.getByLabelText('Rue et numéro')).toHaveValue('Molenstraat 23')
    expect(screen.getByLabelText('Code postal')).toHaveValue('1700')
    expect(screen.getByLabelText('Commune')).toHaveValue('Dilbeek')
    expect(screen.getByLabelText('Horaires')).toHaveValue(COORDONNEES_PAR_DEFAUT.horaires.fr)
    expect(screen.getByLabelText('Horaires en néerlandais')).toHaveValue(COORDONNEES_PAR_DEFAUT.horaires.nl)
    expect(screen.queryByText('Traduction à vérifier')).toBeNull()
  })

  it('décocher « Même numéro » montre WhatsApp, avec son aide ; il est décoché si le numéro diffère', async () => {
    const user = userEvent.setup()
    const { unmount } = rendre()
    await user.click(screen.getByLabelText('Même numéro que le téléphone'))
    expect(screen.getByLabelText('WhatsApp')).toHaveValue('')
    expect(screen.getByText('Ce numéro doit avoir WhatsApp.')).toBeInTheDocument()
    unmount()
    rendre(actuelles({ whatsappE164: '+32470123456' }))
    expect(screen.getByLabelText('Même numéro que le téléphone')).not.toBeChecked()
    expect(screen.getByLabelText('WhatsApp')).toHaveValue('+32 470 12 34 56')
  })

  it('sans WhatsApp enregistré, la case est décochée et le champ vide', () => {
    rendre(actuelles({ whatsappE164: null }))
    expect(screen.getByLabelText('Même numéro que le téléphone')).not.toBeChecked()
    expect(screen.getByLabelText('WhatsApp')).toHaveValue('')
  })

  it('envoie la saisie, dit « Enregistré » ', async () => {
    const user = userEvent.setup()
    rendre()
    await user.clear(screen.getByLabelText('Commune'))
    await user.type(screen.getByLabelText('Commune'), 'Asse')
    await user.click(bouton())
    expect(await screen.findByText('Enregistré. Le site est à jour dans moins d’une minute.')).toBeInTheDocument()
    expect(enregistrer).toHaveBeenCalledWith({
      telephone: '+32 477 49 24 22',
      whatsappMemeNumero: true,
      whatsapp: '',
      email: 'betaprosrl@hotmail.com',
      adresse: 'Molenstraat 23',
      codePostal: '1700',
      commune: 'Asse',
      horairesFr: COORDONNEES_PAR_DEFAUT.horaires.fr,
      horairesNl: COORDONNEES_PAR_DEFAUT.horaires.nl,
    })
  })

  it('un téléphone invalide est refusé tout de suite, sans appeler le serveur', async () => {
    const user = userEvent.setup()
    rendre()
    await user.clear(screen.getByLabelText('Téléphone'))
    await user.type(screen.getByLabelText('Téléphone'), '+33 6 12 34 56 78')
    await user.click(bouton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce numéro de téléphone n’est pas valable. Écrivez un numéro belge, par exemple 0470 12 34 56.')
    expect(enregistrer).not.toHaveBeenCalled()
  })

  it('un WhatsApp invalide (case décochée) est refusé tout de suite ; vide, il est accepté', async () => {
    const user = userEvent.setup()
    rendre()
    await user.click(screen.getByLabelText('Même numéro que le téléphone'))
    await user.type(screen.getByLabelText('WhatsApp'), '12')
    await user.click(bouton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce numéro WhatsApp n’est pas valable.')
    expect(enregistrer).not.toHaveBeenCalled()
    await user.clear(screen.getByLabelText('WhatsApp'))
    await user.click(bouton())
    await waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(1))
    expect(enregistrer.mock.calls[0][0]).toMatchObject({ whatsappMemeNumero: false, whatsapp: '' })
  })

  it.each([
    ['telephone_invalide', 'Ce numéro de téléphone n’est pas valable.'],
    ['whatsapp_invalide', 'Ce numéro WhatsApp n’est pas valable.'],
    ['email_invalide', 'Écrivez une adresse e-mail valide, elle est affichée sur le site.'],
    ['code_postal_invalide', 'Le code postal a quatre chiffres, par exemple 1700.'],
    ['texte_manquant', 'Remplissez la commune et les horaires.'],
    ['texte_trop_long', 'Un texte est trop long : 120 caractères au plus par champ.'],
    ['nl_manquant', 'Écrivez aussi les horaires en néerlandais.'],
  ] as const)('un refus « %s » du serveur a son message', async (raison, message) => {
    const user = userEvent.setup()
    enregistrer.mockResolvedValue({ etat: 'refuse', raison })
    rendre()
    await user.click(bouton())
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByText(/Enregistré\./)).toBeNull()
  })

  it('session expirée : message et lien vers la connexion', async () => {
    const user = userEvent.setup()
    enregistrer.mockResolvedValue({ etat: 'session_expiree' })
    rendre()
    await user.click(bouton())
    expect(await screen.findByText(/Votre session a expiré/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reconnectez-vous.' })).toHaveAttribute('href', '/admin/connexion')
  })

  it('erreur technique ou réseau coupé : message de nouvel essai, saisie gardée', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    enregistrer.mockResolvedValueOnce({ etat: 'erreur_technique' })
    rendre()
    await user.clear(screen.getByLabelText('Commune'))
    await user.type(screen.getByLabelText('Commune'), 'Asse')
    await user.click(bouton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Un problème est survenu. Réessayez dans un instant.')
    expect(screen.getByLabelText('Commune')).toHaveValue('Asse')
    enregistrer.mockRejectedValueOnce(new Error('réseau'))
    await user.click(bouton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Un problème est survenu.')
  })

  it('désactive « Enregistrer » pendant l’envoi, un seul envoi', async () => {
    const user = userEvent.setup()
    let finir!: () => void
    enregistrer.mockImplementation(() => new Promise((r) => (finir = () => r({ etat: 'ok' }))))
    rendre()
    await user.click(bouton())
    await waitFor(() => expect(bouton()).toBeDisabled())
    finir()
    await screen.findByText(/Enregistré\./)
    expect(enregistrer).toHaveBeenCalledTimes(1)
  })

  it('affiche « Traduction à vérifier » quand le néerlandais des horaires l’exige', () => {
    rendre(actuelles({ horairesNlAVerifier: true }))
    expect(screen.getByText('Traduction à vérifier')).toBeInTheDocument()
  })

  it('traduction épuisée : le néerlandais est demandé à la main', () => {
    rendre(actuelles(), true)
    expect(screen.getByText(/écrivez aussi les horaires en néerlandais/)).toBeInTheDocument()
  })

  it('e-mail vidé : envoyé vide (l’élément disparaît du site)', async () => {
    const user = userEvent.setup()
    rendre()
    await user.clear(screen.getByLabelText('E-mail affiché'))
    await user.click(bouton())
    await waitFor(() => expect(enregistrer).toHaveBeenCalled())
    expect(enregistrer.mock.calls[0][0].email).toBe('')
  })

  it('le message « Enregistré » reste après un nouveau rendu aux valeurs mises à jour, et le néerlandais suit les props', async () => {
    const user = userEvent.setup()
    const { rerender } = rendre()
    await user.click(bouton())
    await screen.findByText(/Enregistré\./)
    const maj = actuelles({ horaires: { fr: 'Du lundi au samedi', nl: 'NL retraduit' }, horairesNlAVerifier: true })
    rerender(<FormulaireCoordonnees actuelles={maj} traductionEpuisee={false} enregistrer={enregistrer} retour={retourVers('menu', 'menu')} />)
    expect(screen.getByText(/Enregistré\./)).toBeInTheDocument()
    expect(screen.getByLabelText('Horaires en néerlandais')).toHaveValue('NL retraduit')
    expect(screen.getByText('Traduction à vérifier')).toBeInTheDocument()
  })
})
