// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dimensionsReduites, LIMITE_OCTETS, planEnvoi, reduirePhoto } from './reduction'

describe('dimensionsReduites', () => {
  it('ramène le grand côté à 3000 px en gardant les proportions', () => {
    expect(dimensionsReduites(4032, 3024)).toEqual({ largeur: 3000, hauteur: 2250 })
    expect(dimensionsReduites(3024, 4032)).toEqual({ largeur: 2250, hauteur: 3000 })
  })
  it("n'agrandit jamais une petite photo", () => {
    expect(dimensionsReduites(1200, 900)).toEqual({ largeur: 1200, hauteur: 900 })
  })
})

describe('planEnvoi', () => {
  it('envoie la version réduite quand elle passe sous la limite', () => {
    expect(planEnvoi({ taille: 14e6, decodable: true, tailleReduite: 3e6 })).toBe('reduite')
  })
  it('refuse quand même réduite, la photo est trop lourde', () => {
    expect(planEnvoi({ taille: 14e6, decodable: true, tailleReduite: 11e6 })).toBe('trop_lourde')
  })
  it("envoie telle quelle une photo illisible de 10 Mo ou moins (point de vigilance 4)", () => {
    expect(planEnvoi({ taille: 8e6, decodable: false })).toBe('originale')
    expect(planEnvoi({ taille: LIMITE_OCTETS, decodable: false })).toBe('originale')
  })
  it('refuse une photo illisible de plus de 10 Mo', () => {
    expect(planEnvoi({ taille: 12e6, decodable: false })).toBe('trop_lourde')
  })
})

/* jsdom n'a pas createImageBitmap : c'est le cas d'un navigateur qui ne sait
   pas lire la photo (HEIC sur Android, fichier abîmé). */
describe('reduirePhoto sans décodage possible', () => {
  it('envoie le fichier tel quel quand il fait 10 Mo ou moins', async () => {
    const fichier = new File(['abc'], 'photo.heic', { type: 'image/heic' })
    const r = await reduirePhoto(fichier)
    expect(r).toEqual({ etat: 'pret', envoi: fichier, largeurOrigine: null })
    expect(r.etat === 'pret' && r.envoi).toBe(fichier)
  })
  it('refuse proprement un fichier de plus de 10 Mo', async () => {
    const fichier = new File(['abc'], 'photo.heic', { type: 'image/heic' })
    Object.defineProperty(fichier, 'size', { value: LIMITE_OCTETS + 1 })
    expect(await reduirePhoto(fichier)).toEqual({ etat: 'trop_lourde' })
  })
})

/* Un navigateur qui lit la photo : createImageBitmap et la toile sont simulés. */
describe('reduirePhoto avec décodage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function simulerDecodage() {
    const close = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4032, height: 3024, close })))
    return { close }
  }

  it("retombe sur l'original quand la toile n'a pas de contexte (Safari iOS à court de mémoire), jamais une photo noire", async () => {
    const { close } = simulerDecodage()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementation((rappel) => rappel(new Blob(['noir'], { type: 'image/jpeg' })))
    const fichier = new File(['abc'], 'photo.jpg', { type: 'image/jpeg' })
    expect(await reduirePhoto(fichier)).toEqual({ etat: 'pret', envoi: fichier, largeurOrigine: null })
    expect(toBlob).not.toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
  })

  it('refuse quand la toile n’a pas de contexte et que l’original dépasse 10 Mo', async () => {
    simulerDecodage()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((rappel) => rappel(new Blob(['noir'], { type: 'image/jpeg' })))
    const fichier = new File(['abc'], 'photo.jpg', { type: 'image/jpeg' })
    Object.defineProperty(fichier, 'size', { value: LIMITE_OCTETS + 1 })
    expect(await reduirePhoto(fichier)).toEqual({ etat: 'trop_lourde' })
  })

  it('envoie la version réduite et libère la toile après l’encodage', async () => {
    simulerDecodage()
    const drawImage = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D)
    const reduite = new Blob(['jpeg'], { type: 'image/jpeg' })
    const creer = vi.spyOn(document, 'createElement')
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, rappel) {
      expect(this.width).toBe(3000)
      rappel(reduite)
    })
    const fichier = new File(['abc'], 'photo.jpg', { type: 'image/jpeg' })
    expect(await reduirePhoto(fichier)).toEqual({ etat: 'pret', envoi: reduite, largeurOrigine: 4032 })
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 3000, 2250)
    const toile = creer.mock.results[0].value as HTMLCanvasElement
    expect(toile.width).toBe(0)
    expect(toile.height).toBe(0)
  })
})
