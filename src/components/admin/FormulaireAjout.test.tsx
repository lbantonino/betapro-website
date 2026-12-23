// @vitest-environment jsdom
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { retourVers, type Vers } from '@/lib/admin/ecrans'
import type { SignatureEnvoi } from '@/lib/photos/types'
import { FormulaireAjout, type Envoi } from './FormulaireAjout'

/* Venu de l'écran Réalisations : le cas des tests qui ne parlent pas de l'origine. */
const GALERIE = { vers: { liste: 'galerie' } as Vers, retour: retourVers('realisations', 'menu') }

const SIGNATURE: SignatureEnvoi = {
  cloudName: 'demo',
  apiKey: '123',
  timestamp: 1,
  signature: 'abc',
  dossier: 'essai/betapro/realisations',
  type: 'upload',
  formats: 'jpg',
  transformation: 'fl_force_strip',
}

function faux(surcharge: Partial<Envoi> = {}) {
  let n = 0
  const envoyer = {
    signer: vi.fn<Envoi['signer']>(async () => SIGNATURE),
    preparer: vi.fn<Envoi['preparer']>(async () => ({ etat: 'pret', envoi: new Blob(['x']), largeurOrigine: 2000 })),
    televerser: vi.fn<Envoi['televerser']>(async () => `essai/betapro/realisations/photo-${++n}`),
    publier: vi.fn<Envoi['publier']>(async () => ({ etat: 'ok' })),
    ...surcharge,
  }
  return envoyer
}

const photo = (nom: string) => new File(['x'], nom, { type: 'image/jpeg' })

async function choisir(user: ReturnType<typeof userEvent.setup>, ...noms: string[]) {
  await user.upload(screen.getByLabelText('Choisir dans la galerie'), noms.map(photo))
}

/* Lâche des fichiers sur la page, comme depuis un dossier de l'ordinateur. */
function deposer(fichiers: File[], types = ['Files']) {
  const e = createEvent.drop(document.body, { dataTransfer: { files: fichiers, types } })
  fireEvent(document.body, e)
  return e
}

beforeEach(() => {
  let i = 0
  URL.createObjectURL = vi.fn(() => `blob:aperçu-${++i}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => vi.restoreAllMocks())

describe('FormulaireAjout, par glisser-déposer', () => {
  const rendre = (envoyer = faux()) => render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)

  it('ajoute les photos lâchées n’importe où sur la page', () => {
    rendre()
    deposer([photo('a.jpg'), photo('b.jpg')])
    expect(screen.getAllByLabelText('Titre')).toHaveLength(2)
    deposer([photo('c.jpg')])
    expect(screen.getAllByLabelText('Titre')).toHaveLength(3)
  })

  it('accepte une photo d’iPhone que le navigateur ne reconnaît pas, à son nom', () => {
    rendre()
    deposer([new File(['x'], 'IMG_0042.HEIC', { type: '' })])
    expect(screen.getAllByLabelText('Titre')).toHaveLength(1)
  })

  it('un fichier qui n’est pas une photo ne s’ouvre pas à la place de l’admin, et on le dit', () => {
    rendre()
    const e = deposer([new File(['x'], 'devis.pdf', { type: 'application/pdf' })])
    expect(e.defaultPrevented).toBe(true)
    expect(screen.getByRole('alert')).toHaveTextContent('Ce fichier n’est pas une photo.')
    deposer([photo('a.jpg')])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('laisse glisser du texte dans un champ', () => {
    rendre()
    expect(deposer([], ['text/plain']).defaultPrevented).toBe(false)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  /* Chrome compte une image de la page comme un fichier : lâchée un peu plus loin, elle serait ajoutée une seconde fois. */
  it('une image de la page tirée par mégarde ne part pas ; le texte, lui, se glisse toujours', () => {
    rendre()
    deposer([photo('a.jpg')])
    const tirer = (cible: Element, types: string[]) => {
      const e = createEvent.dragStart(cible, { dataTransfer: { files: [], types } })
      fireEvent(cible, e)
      return e
    }
    expect(tirer(screen.getByAltText('Aperçu de la photo 1'), ['text/uri-list', 'text/html', 'Files']).defaultPrevented).toBe(true)
    expect(tirer(screen.getByAltText('Aperçu de la photo 1'), ['text/html']).defaultPrevented).toBe(true)
    expect(tirer(screen.getByLabelText('Titre'), ['text/plain']).defaultPrevented).toBe(false)
  })

  it('garde la limite de 20 photos par envoi', () => {
    rendre()
    deposer(Array.from({ length: 21 }, (_, i) => photo(`${i}.jpg`)))
    expect(screen.getByRole('alert')).toHaveTextContent('20 photos au plus par envoi.')
    expect(screen.queryAllByLabelText('Titre')).toHaveLength(0)
  })

  it('pendant l’envoi, une photo lâchée n’est ni ajoutée ni ouverte', async () => {
    const user = userEvent.setup()
    let finir: (id: string) => void = () => {}
    const envoyer = faux({ televerser: vi.fn(() => new Promise<string>((r) => (finir = r))) })
    rendre(envoyer)
    deposer([photo('a.jpg')])
    await user.type(screen.getByLabelText('Titre'), 'Cuisine ouverte')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
    await screen.findByText(/Envoi de la photo 1 sur 1/)
    expect(deposer([photo('b.jpg')]).defaultPrevented).toBe(true)
    finir('essai/betapro/realisations/x')
    expect(await screen.findByText('1 photo publiée')).toBeVisible()
    expect(envoyer.publier).toHaveBeenCalledWith([expect.objectContaining({ titreFr: 'Cuisine ouverte' })])
  })
})

/* Sur ordinateur, la colonne de gauche est toujours là : un clic et tout était perdu, sans un mot. */
describe('FormulaireAjout, des photos choisies et pas encore publiées', () => {
  const QUESTION = 'Quitter cette page ? Vos photos ne sont pas encore publiées.'

  function rendre(reponse: boolean) {
    const confirmer = vi.fn(() => reponse)
    vi.stubGlobal('confirm', confirmer)
    const parti = vi.fn((e: { preventDefault(): void }) => e.preventDefault())
    render(
      <>
        <a href="/admin/site/accueil" onClick={parti}>
          Accueil
        </a>
        <a href="/fr" target="_blank" rel="noopener" onClick={parti}>
          Voir le site
        </a>
        <FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={faux()} />
      </>,
    )
    return { confirmer, parti }
  }
  /* Fermer l'onglet ou recharger : le navigateur prévient quand la page le lui demande. */
  const previent = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

  afterEach(() => vi.unstubAllGlobals())

  it('sans photo choisie, on part librement', async () => {
    const { confirmer, parti } = rendre(false)
    await userEvent.setup().click(screen.getByRole('link', { name: 'Accueil' }))
    expect(confirmer).not.toHaveBeenCalled()
    expect(parti).toHaveBeenCalledTimes(1)
    expect(previent()).toBe(false)
  })

  it('un clic ailleurs demande d’abord ; « Annuler » garde les photos et les textes', async () => {
    const user = userEvent.setup()
    const { confirmer, parti } = rendre(false)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('link', { name: 'Accueil' }))
    expect(confirmer).toHaveBeenCalledWith(QUESTION)
    expect(parti).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Titre')).toHaveValue('Cuisine')
    expect(previent()).toBe(true)
  })

  it('« OK » laisse partir', async () => {
    const user = userEvent.setup()
    const { confirmer, parti } = rendre(true)
    await choisir(user, 'a.jpg')
    await user.click(screen.getByRole('link', { name: 'Accueil' }))
    expect(confirmer).toHaveBeenCalledTimes(1)
    expect(parti).toHaveBeenCalledTimes(1)
  })

  it('« Voir le site » s’ouvre dans un autre onglet : rien à perdre, rien à demander', async () => {
    const user = userEvent.setup()
    const { confirmer, parti } = rendre(false)
    await choisir(user, 'a.jpg')
    await user.click(screen.getByRole('link', { name: 'Voir le site' }))
    expect(confirmer).not.toHaveBeenCalled()
    expect(parti).toHaveBeenCalledTimes(1)
  })

  it('une fois les photos publiées, plus de question', async () => {
    const user = userEvent.setup()
    const { confirmer, parti } = rendre(false)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
    await screen.findByText('1 photo publiée')
    await user.click(screen.getByRole('link', { name: 'Accueil' }))
    expect(confirmer).not.toHaveBeenCalled()
    expect(parti).toHaveBeenCalledTimes(1)
    expect(previent()).toBe(false)
  })
})

/* Avec plusieurs photos la page est longue : un refus affiché plus haut passait inaperçu. */
describe('FormulaireAjout, le message d’un refus vient à l’écran', () => {
  let vus: Element[]
  beforeEach(() => {
    vus = []
    Element.prototype.scrollIntoView = function (this: Element) {
      vus.push(this)
    }
  })
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })
  const rendre = (envoyer = faux()) => render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)

  it('un fichier refusé en bas de page, à chaque fois', () => {
    rendre()
    deposer([photo('a.jpg')])
    expect(vus).toHaveLength(0)
    const pdf = () => new File(['x'], 'devis.pdf', { type: 'application/pdf' })
    deposer([pdf()])
    expect(vus.at(-1)).toHaveTextContent('Ce fichier n’est pas une photo.')
    deposer([pdf()])
    expect(vus).toHaveLength(2)
  })

  it('le premier champ à corriger quand « Publier » refuse', async () => {
    const user = userEvent.setup()
    rendre()
    await choisir(user, 'a.jpg', 'b.jpg', 'c.jpg')
    await user.type(screen.getAllByLabelText('Titre')[0], 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier les 3 photos' }))
    expect(vus.at(-1)).toHaveTextContent('Ajoutez un titre.')
    expect(screen.getAllByRole('article')[1]).toContainElement(vus.at(-1) as HTMLElement)
  })

  it('le refus du serveur, au retour de l’envoi ; rien ne bouge quand tout est publié', async () => {
    const user = userEvent.setup()
    const publier = vi
      .fn<Envoi['publier']>()
      .mockResolvedValueOnce({ etat: 'refuse', raison: 'texte_trop_long', index: 1 })
      .mockResolvedValueOnce({ etat: 'ok' })
    rendre(faux({ publier }))
    await choisir(user, 'a.jpg', 'b.jpg')
    for (const c of screen.getAllByLabelText('Titre')) await user.type(c, 'Titre')
    await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))
    await waitFor(() => expect(vus.at(-1)).toHaveTextContent('Ce texte est trop long.'))
    expect(vus).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))
    await screen.findByText('2 photos publiées')
    expect(vus).toHaveLength(1)
  })
})

describe('FormulaireAjout', () => {
  async function publierUne(publier: Envoi['publier']) {
    const user = userEvent.setup()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={faux({ publier })} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine ouverte')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
    await screen.findByText('1 photo publiée')
  }

  it('dit que le néerlandais a été traduit tout seul seulement quand la traduction a eu lieu', async () => {
    await publierUne(vi.fn(async () => ({ etat: 'ok' as const, nl: 'traduit' as const })))
    expect(screen.getByText(/Le néerlandais a été traduit tout seul\./)).toBeVisible()
    expect(screen.queryByText(/Vérifiez le néerlandais/)).toBeNull()
  })

  it('sans clé DeepL ou après une panne : « Vérifiez le néerlandais dans la fiche »', async () => {
    await publierUne(vi.fn(async () => ({ etat: 'ok' as const, nl: 'a_verifier' as const })))
    expect(screen.getByText(/Vérifiez le néerlandais dans la fiche\./)).toBeVisible()
    expect(screen.queryByText(/traduit tout seul/)).toBeNull()
  })

  it('néerlandais écrit à la main : ni l’une ni l’autre phrase', async () => {
    await publierUne(vi.fn(async () => ({ etat: 'ok' as const, nl: 'saisi' as const })))
    expect(screen.queryByText(/traduit tout seul/)).toBeNull()
    expect(screen.queryByText(/Vérifiez le néerlandais/)).toBeNull()
  })

  it("refuse une photo sans titre, sous son champ, et n'envoie rien", async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg', 'b.jpg')
    await user.type(screen.getAllByLabelText('Titre')[0], 'Cuisine ouverte')
    await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))

    expect(screen.getByText('Ajoutez un titre.')).toBeVisible()
    expect(envoyer.signer).not.toHaveBeenCalled()
    expect(envoyer.publier).not.toHaveBeenCalled()
  })

  it('envoie les photos une à une puis publie les deux saisies dans l’ordre', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg', 'b.jpg')
    const titres = screen.getAllByLabelText('Titre')
    await user.type(titres[0], 'Cuisine ouverte')
    await user.type(titres[1], 'Radiateur')
    await user.type(screen.getAllByLabelText(/Légende/)[1], 'Posé sous la fenêtre')
    await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))

    expect(await screen.findByText('2 photos publiées')).toBeVisible()
    expect(envoyer.signer).toHaveBeenCalledTimes(1)
    expect(envoyer.televerser).toHaveBeenCalledTimes(2)
    expect(envoyer.publier).toHaveBeenCalledWith([
      expect.objectContaining({
        publicId: 'essai/betapro/realisations/photo-1',
        titreFr: 'Cuisine ouverte',
        legendeFr: '',
        metier: 'gros-oeuvre',
      }),
      expect.objectContaining({
        publicId: 'essai/betapro/realisations/photo-2',
        titreFr: 'Radiateur',
        legendeFr: 'Posé sous la fenêtre',
      }),
    ])
    expect(screen.getByRole('link', { name: 'Voir la page Réalisations' })).toHaveAttribute('href', '/admin/site/realisations')
    expect(screen.getByText(/Elles sont sur le site, en premier dans leur liste\./)).toBeVisible()
  })

  it('annonce la progression « Envoi de la photo 1 sur 2 »', async () => {
    const user = userEvent.setup()
    let liberer: (id: string) => void = () => {}
    const envoyer = faux({ televerser: vi.fn(() => new Promise<string>((r) => (liberer = r))) })
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg', 'b.jpg')
    for (const c of screen.getAllByLabelText('Titre')) await user.type(c, 'Titre')
    await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))

    expect(await screen.findByText(/Envoi de la photo 1 sur 2/)).toBeVisible()
    liberer('essai/betapro/realisations/x')
  })

  it("quota épuisé : avertit et rend le titre en néerlandais obligatoire", async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee envoyer={envoyer} />)
    expect(
      screen.getByText("La traduction automatique n'est plus disponible : écrivez aussi le texte en néerlandais."),
    ).toBeVisible()
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
    expect(screen.getByText('Écrivez aussi le texte en néerlandais.')).toBeVisible()
    expect(envoyer.signer).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Titre en néerlandais'), 'Keuken')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
    expect(await screen.findByText('1 photo publiée')).toBeVisible()
    expect(envoyer.publier).toHaveBeenCalledWith([expect.objectContaining({ titreNl: 'Keuken' })])
  })

  it('sans quota épuisé, aucun champ néerlandais', async () => {
    const user = userEvent.setup()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={faux()} />)
    await choisir(user, 'a.jpg')
    expect(screen.queryByLabelText('Titre en néerlandais')).toBeNull()
  })

  it('photo trop lourde même réduite : message clair, rien de publié', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ preparer: vi.fn(async () => ({ etat: 'trop_lourde' as const })) })
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))

    expect(
      await screen.findByText('Cette photo dépasse 10 Mo, même réduite. Choisissez-en une autre.'),
    ).toBeVisible()
    expect(envoyer.publier).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Titre')).toHaveValue('Cuisine')
  })

  it('session expirée : message, lien de reconnexion, textes gardés', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ publier: vi.fn(async () => ({ etat: 'session_expiree' as const })) })
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine ouverte')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))

    expect(await screen.findByText(/Votre session a expiré\./)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Reconnectez-vous.' })).toHaveAttribute('href', '/admin/connexion')
    expect(screen.getByLabelText('Titre')).toHaveValue('Cuisine ouverte')
  })

  it("session expirée dès la signature : rien n'est envoyé", async () => {
    const user = userEvent.setup()
    const envoyer = faux({ signer: vi.fn(async () => ({ etat: 'session_expiree' as const })) })
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
    expect(await screen.findByText(/Votre session a expiré\./)).toBeVisible()
    expect(envoyer.televerser).not.toHaveBeenCalled()
  })

  it('refus du serveur sur la 2e photo : le message apparaît sur cette photo', async () => {
    const user = userEvent.setup()
    const envoyer = faux({ publier: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'texte_trop_long' as const, index: 1 })) })
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg', 'b.jpg')
    for (const c of screen.getAllByLabelText('Titre')) await user.type(c, 'Titre')
    await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))

    const cartes = await screen.findAllByRole('article')
    expect(within(cartes[1]).getByText('Ce texte est trop long.')).toBeVisible()
    expect(within(cartes[0]).queryByText('Ce texte est trop long.')).toBeNull()
  })

  it("erreur technique : propose « Réessayer » sans renvoyer les photos déjà envoyées", async () => {
    const user = userEvent.setup()
    const publier = vi
      .fn<Envoi['publier']>()
      .mockRejectedValueOnce(new Error('réseau'))
      .mockResolvedValueOnce({ etat: 'ok' })
    const envoyer = faux({ publier })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))

    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByText('1 photo publiée')).toBeVisible()
    expect(envoyer.televerser).toHaveBeenCalledTimes(1)
    expect(publier).toHaveBeenCalledTimes(2)
  })

  it("libère l'aperçu d'une photo retirée", async () => {
    const user = userEvent.setup()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={faux()} />)
    await choisir(user, 'a.jpg')
    await user.click(screen.getByRole('button', { name: 'Retirer cette photo' }))
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:aperçu-1'))
    expect(screen.queryByLabelText('Titre')).toBeNull()
  })

  it('quota épuisé : la légende en néerlandais devient obligatoire quand la légende française est remplie', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee envoyer={envoyer} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.type(screen.getByLabelText('Titre en néerlandais'), 'Keuken')
    expect(screen.getByLabelText(/^Légende en néerlandais \(facultative\)/)).toBeVisible()
    await user.type(screen.getByLabelText(/^Légende \(facultative\)/), 'Murs abattus')
    expect(screen.queryByLabelText(/^Légende en néerlandais \(facultative\)/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))

    expect(screen.getByText('Écrivez aussi le texte en néerlandais.')).toBeVisible()
    expect(envoyer.signer).not.toHaveBeenCalled()
  })

  it('quota épuisé pendant la publication : les champs néerlandais apparaissent, sans renvoyer la photo', async () => {
    const user = userEvent.setup()
    const publier = vi
      .fn<Envoi['publier']>()
      .mockResolvedValueOnce({ etat: 'refuse', raison: 'nl_manquant', index: 0 })
      .mockResolvedValueOnce({ etat: 'ok' })
    const envoyer = faux({ publier })
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, 'a.jpg')
    await user.type(screen.getByLabelText('Titre'), 'Cuisine')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))

    expect(
      await screen.findByText("La traduction automatique n'est plus disponible : écrivez aussi le texte en néerlandais."),
    ).toBeVisible()
    expect(screen.getByLabelText('Titre')).toHaveValue('Cuisine')
    await user.type(screen.getByLabelText('Titre en néerlandais'), 'Keuken')
    await user.click(screen.getByRole('button', { name: 'Publier la photo' }))

    expect(await screen.findByText('1 photo publiée')).toBeVisible()
    expect(envoyer.televerser).toHaveBeenCalledTimes(1)
    expect(publier).toHaveBeenLastCalledWith([expect.objectContaining({ titreNl: 'Keuken' })])
  })

  it('refuse plus de 20 photos avant tout envoi', async () => {
    const user = userEvent.setup()
    const envoyer = faux()
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
    await choisir(user, ...Array.from({ length: 21 }, (_, i) => `p${i}.jpg`))

    expect(screen.getByText('20 photos au plus par envoi.')).toBeVisible()
    expect(screen.queryByLabelText('Titre')).toBeNull()
    expect(envoyer.signer).not.toHaveBeenCalled()
  })

  it('les deux boutons de choix de photo montrent le focus au clavier', () => {
    render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={faux()} />)
    for (const nom of ['Choisir dans la galerie', 'Prendre une photo']) {
      expect(screen.getByLabelText(nom).closest('label')).toHaveClass('has-[:focus-visible]:outline-2')
    }
  })

  describe('destination', () => {
    async function preparer(envoyer = faux()) {
      const user = userEvent.setup()
      render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={envoyer} />)
      await choisir(user, 'a.jpg', 'b.jpg')
      return { user, envoyer }
    }

    it('chaque photo montre les deux cases, avec le nom du métier choisi', async () => {
      const { user } = await preparer()
      const pages = screen.getAllByRole('checkbox', { name: 'Page Réalisations' })
      expect(pages).toHaveLength(2)
      pages.forEach((c) => expect((c as HTMLInputElement).checked).toBe(true))
      expect(screen.getAllByLabelText('Page du service « Gros œuvre et maçonnerie »')).toHaveLength(2)
      await user.selectOptions(screen.getAllByLabelText('Métier')[0], 'toiture')
      expect(screen.getAllByLabelText('Page du service « Toiture »')).toHaveLength(1)
      expect(screen.getAllByLabelText('Page du service « Gros œuvre et maçonnerie »')).toHaveLength(1)
    })

    it('donne les deux aides, avec les seuils', async () => {
      await preparer()
      expect(screen.getAllByText('La galerie apparaît dès 4 photos.')).toHaveLength(2)
      expect(
        screen.getAllByText('La section « Nos réalisations en Gros œuvre et maçonnerie » apparaît dès 3 photos.'),
      ).toHaveLength(2)
    })

    it('aucune case cochée bloque « Publier » pour cette photo', async () => {
      const { user, envoyer } = await preparer()
      await user.type(screen.getAllByLabelText('Titre')[0], 'A')
      await user.type(screen.getAllByLabelText('Titre')[1], 'B')
      await user.click(screen.getAllByLabelText('Page Réalisations')[1])
      await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))
      expect(screen.getByText('Cochez au moins un endroit où montrer la photo.')).toBeVisible()
      expect(envoyer.signer).not.toHaveBeenCalled()
      expect(envoyer.publier).not.toHaveBeenCalled()
    })

    it('la saisie envoyée porte les deux valeurs', async () => {
      const { user, envoyer } = await preparer()
      await user.type(screen.getAllByLabelText('Titre')[0], 'A')
      await user.type(screen.getAllByLabelText('Titre')[1], 'B')
      await user.click(screen.getAllByLabelText(/^Page du service/)[0])
      await user.click(screen.getAllByLabelText('Page Réalisations')[1])
      await user.click(screen.getAllByLabelText(/^Page du service/)[1])
      await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))
      await screen.findByText('2 photos publiées')
      const saisies = vi.mocked(envoyer.publier).mock.calls[0][0]
      expect(saisies.map((x) => [x.surRealisations, x.surService])).toEqual([
        [true, true],
        [false, true],
      ])
    })

    it('un refus « destination_manquante » dit le message sous la photo', async () => {
      const { user } = await preparer(faux({ publier: vi.fn(async () => ({ etat: 'refuse' as const, raison: 'destination_manquante' as const, index: 0 })) }))
      await user.type(screen.getAllByLabelText('Titre')[0], 'A')
      await user.type(screen.getAllByLabelText('Titre')[1], 'B')
      await user.click(screen.getByRole('button', { name: 'Publier les 2 photos' }))
      expect(await screen.findByText('Cochez au moins un endroit où montrer la photo.')).toBeVisible()
    })
  })

  describe('ouvert depuis une page', () => {
    it('depuis la page Toiture : seule la case du service est cochée, métier Toiture', async () => {
      const user = userEvent.setup()
      render(
        <FormulaireAjout
          vers={{ liste: 'service', metier: 'toiture' }}
          retour={retourVers('services/toiture', 'menu')}
          traductionEpuisee={false}
          envoyer={faux()}
        />,
      )
      await choisir(user, 'a.jpg')
      expect(screen.getByRole('checkbox', { name: 'Page du service « Toiture »' })).toBeChecked()
      expect(screen.getByRole('checkbox', { name: 'Page Réalisations' })).not.toBeChecked()
      expect(screen.getByLabelText('Métier')).toHaveValue('toiture')
    })

    it('depuis l’écran Réalisations : seule « Page Réalisations » est cochée', async () => {
      const user = userEvent.setup()
      render(<FormulaireAjout {...GALERIE} traductionEpuisee={false} envoyer={faux()} />)
      await choisir(user, 'a.jpg')
      expect(screen.getByRole('checkbox', { name: 'Page Réalisations' })).toBeChecked()
      expect(screen.getByRole('checkbox', { name: /Page du service/ })).not.toBeChecked()
      expect(screen.getByLabelText('Métier')).toHaveValue('gros-oeuvre')
    })

    it('depuis le menu : aucune case cochée, et publier sans en cocher est refusé', async () => {
      const user = userEvent.setup()
      const envoyer = faux()
      render(<FormulaireAjout vers={null} retour={retourVers('menu', 'menu')} traductionEpuisee={false} envoyer={envoyer} />)
      await choisir(user, 'a.jpg')
      expect(screen.getByRole('checkbox', { name: 'Page Réalisations' })).not.toBeChecked()
      expect(screen.getByRole('checkbox', { name: /Page du service/ })).not.toBeChecked()
      await user.type(screen.getByLabelText('Titre'), 'Cuisine')
      await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
      expect(screen.getByText('Cochez au moins un endroit où montrer la photo.')).toBeVisible()
      expect(envoyer.publier).not.toHaveBeenCalled()
    })

    it('l’en-tête ramène à la page d’origine', () => {
      render(
        <FormulaireAjout
          vers={{ liste: 'service', metier: 'toiture' }}
          retour={retourVers('services/toiture', 'menu')}
          traductionEpuisee={false}
          envoyer={faux()}
        />,
      )
      expect(screen.getByRole('link', { name: 'Toiture' })).toHaveAttribute('href', '/admin/site/services/toiture')
    })

    it('écran de fin : « Voir la page Toiture », « en premier dans sa liste »', async () => {
      const user = userEvent.setup()
      render(
        <FormulaireAjout
          vers={{ liste: 'service', metier: 'toiture' }}
          retour={retourVers('services/toiture', 'menu')}
          traductionEpuisee={false}
          envoyer={faux()}
        />,
      )
      await choisir(user, 'a.jpg')
      await user.type(screen.getByLabelText('Titre'), 'Toit refait')
      await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
      await screen.findByText('1 photo publiée')
      expect(screen.getByText(/Elle est sur le site, en premier dans sa liste\./)).toBeVisible()
      expect(screen.getByRole('link', { name: 'Voir la page Toiture' })).toHaveAttribute('href', '/admin/site/services/toiture')
    })

    it('écran de fin depuis le menu : « Retour au menu »', async () => {
      const user = userEvent.setup()
      render(<FormulaireAjout vers={null} retour={retourVers('menu', 'menu')} traductionEpuisee={false} envoyer={faux()} />)
      await choisir(user, 'a.jpg')
      await user.type(screen.getByLabelText('Titre'), 'Cuisine')
      await user.click(screen.getByRole('checkbox', { name: 'Page Réalisations' }))
      await user.click(screen.getByRole('button', { name: 'Publier la photo' }))
      await screen.findByText('1 photo publiée')
      expect(screen.getByRole('link', { name: 'Retour au menu' })).toHaveAttribute('href', '/admin')
    })
  })
})
