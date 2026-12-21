// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { COORDONNEES_PAR_DEFAUT } from '@/content/entreprise'
import { TEXTES } from '@/content/textes'
import type { Resultat } from '@/lib/demandes/traiter'
import { FormulaireRappel } from './FormulaireRappel'

const vendredi19h = () => new Date('2026-12-18T19:00:00+01:00')
const lundi13h = () => new Date('2026-12-21T13:00:00+01:00')

function actionEnAttente() {
  let finir!: (r: Resultat) => void
  const action = vi.fn<(precedent: Resultat | null, fd: FormData) => Promise<Resultat>>(
    () => new Promise<Resultat>((r) => (finir = r)),
  )
  return { action, finir: (r: Resultat) => finir(r) }
}

async function remplirEtEnvoyer(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nom'), 'Jean')
  await user.type(screen.getByLabelText('Téléphone'), '0470 12 34 56')
  await user.click(screen.getByRole('button', { name: 'Demander un rappel' }))
}

describe('FormulaireRappel', () => {
  it('propose les jours à partir du lundi quand on est vendredi soir', () => {
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={vi.fn()} horloge={vendredi19h} />)
    const jours = within(screen.getByLabelText('Jour')).getAllByRole('option')
    expect(jours[0]).toHaveTextContent('Lundi 21 décembre')
    expect(jours).toHaveLength(10)
  })

  it('ne propose que les moments encore possibles du jour choisi', () => {
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={vi.fn()} horloge={lundi13h} />)
    const moments = within(screen.getByLabelText('Moment')).getAllByRole('option')
    expect(moments.map((o) => o.getAttribute('value'))).toEqual(['apres-midi', 'soir'])
  })

  it('cache les précisions sur l’accueil et les ouvre sur demande', async () => {
    const user = userEvent.setup()
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={vi.fn()} horloge={vendredi19h} />)
    expect(screen.queryByLabelText('Message')).toBeNull()
    const bouton = screen.getByRole('button', { name: /ajouter des précisions/i })
    expect(bouton).toHaveAttribute('aria-expanded', 'false')
    await user.click(bouton)
    expect(screen.getByLabelText('Message')).toBeVisible()
    expect(bouton).toHaveAttribute('aria-expanded', 'true')
  })

  it('envoie les champs, montre les erreurs puis la confirmation', async () => {
    const user = userEvent.setup()
    const { action, finir } = actionEnAttente()
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={action} horloge={vendredi19h} />)
    await remplirEtEnvoyer(user)
    expect(screen.getByRole('button', { name: /envoi/i })).toBeDisabled()
    const fd = action.mock.calls[0][1]
    expect(fd.get('telephone')).toBe('0470 12 34 56')
    expect(fd.get('jour')).toBe('2026-12-21')
    expect(fd.get('langue')).toBe('fr')
    expect(String(fd.get('id'))).toMatch(/^[0-9a-f-]{36}$/)
    expect(fd.get('site_web')).toBe('')

    await act(async () => finir({ etat: 'erreurs', erreurs: { telephone: 'telephone_invalide' } }))
    expect(await screen.findByText(TEXTES.fr.erreurs.telephone_invalide)).toBeVisible()
    expect(screen.getByLabelText('Téléphone')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Téléphone')).toHaveValue('0470 12 34 56')

    await user.click(screen.getByRole('button', { name: 'Demander un rappel' }))
    await act(async () => finir({ etat: 'succes' }))
    expect(await screen.findByText(/BetaPro a bien reçu votre demande/)).toHaveTextContent(
      'Nous vous rappelons lundi 21 décembre, soir',
    )
  })

  it('rappelle le numéro quand la demande est refusée', async () => {
    const user = userEvent.setup()
    const { action, finir } = actionEnAttente()
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={action} horloge={vendredi19h} />)
    await remplirEtEnvoyer(user)
    await act(async () => finir({ etat: 'refuse', raison: 'trop_de_demandes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(TEXTES.fr.erreurs.trop_de_demandes)
  })

  it('ouvre les précisions sur la page Contact, en néerlandais', () => {
    render(<FormulaireRappel langue="nl" coordonnees={COORDONNEES_PAR_DEFAUT} variante="contact" action={vi.fn()} horloge={vendredi19h} />)
    expect(screen.getByLabelText('Bericht')).toBeVisible()
    expect(within(screen.getByLabelText('Dag')).getAllByRole('option')[0]).toHaveTextContent('Maandag 21 december')
    expect(screen.getByRole('link', { name: 'privacybeleid' })).toHaveAttribute('href', '/nl/privacy')
  })

  it("attend le jeton anti-spam avant d'envoyer la demande", async () => {
    const user = userEvent.setup()
    let jeton!: HTMLInputElement
    const rendu = vi.spyOn(window.turnstile!, 'render').mockImplementation((el) => {
      jeton = document.createElement('input')
      jeton.type = 'hidden'
      jeton.name = 'cf-turnstile-response'
      el.appendChild(jeton)
      return 'widget-lent'
    })
    const action = vi.fn<(p: Resultat | null, fd: FormData) => Promise<Resultat>>(async () => ({ etat: 'succes' }))
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={action} horloge={vendredi19h} />)
    await remplirEtEnvoyer(user)
    expect(action).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /vérification/i })).toBeDisabled()
    jeton.value = 'jeton-tardif'
    await waitFor(() => expect(action).toHaveBeenCalledTimes(1))
    expect(action.mock.calls[0][1].get('cf-turnstile-response')).toBe('jeton-tardif')
    rendu.mockRestore()
  })

  it("ne réinitialise l'anti-spam qu'après un refus, pas après une erreur de champ", async () => {
    const user = userEvent.setup()
    const reset = vi.spyOn(window.turnstile!, 'reset')
    const action = vi
      .fn<(p: Resultat | null, fd: FormData) => Promise<Resultat>>()
      .mockResolvedValueOnce({ etat: 'erreurs', erreurs: { nom: 'trop_long' } })
      .mockResolvedValueOnce({ etat: 'refuse', raison: 'anti_spam' })
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={action} horloge={vendredi19h} />)
    await remplirEtEnvoyer(user)
    expect(await screen.findByText(TEXTES.fr.erreurs.trop_long)).toBeVisible()
    expect(reset).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Demander un rappel' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(TEXTES.fr.erreurs.anti_spam)
    expect(reset).toHaveBeenCalledTimes(1)
    reset.mockRestore()
  })

  it("garde la saisie et affiche une erreur technique quand l'envoi plante", async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const action = vi.fn<(p: Resultat | null, fd: FormData) => Promise<Resultat>>(async () => {
      throw new TypeError('Failed to fetch')
    })
    render(<FormulaireRappel langue="fr" coordonnees={COORDONNEES_PAR_DEFAUT} variante="accueil" action={action} horloge={vendredi19h} />)
    await remplirEtEnvoyer(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(TEXTES.fr.erreurs.erreur_technique)
    expect(screen.getByLabelText('Nom')).toHaveValue('Jean')
    vi.mocked(console.error).mockRestore()
  })
})
