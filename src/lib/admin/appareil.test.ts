import { describe, expect, it } from 'vitest'
import { decrireAppareil } from './appareil'

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const EDGE =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
const FIREFOX_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:133.0) Gecko/20100101 Firefox/133.0'

describe('decrireAppareil', () => {
  it('reconnaît les navigateurs et systèmes courants', () => {
    expect(decrireAppareil(IPHONE)).toBe('Safari sur iPhone')
    expect(decrireAppareil(ANDROID)).toBe('Chrome sur Android')
    expect(decrireAppareil(EDGE)).toBe('Edge sur Windows')
    expect(decrireAppareil(FIREFOX_MAC)).toBe('Firefox sur Mac')
  })

  it('reconnaît Samsung Internet, iPad et Linux', () => {
    expect(
      decrireAppareil('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36'),
    ).toBe('Samsung Internet sur Android')
    expect(decrireAppareil('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe('Safari sur iPad')
    expect(decrireAppareil('Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0')).toBe('Firefox sur Linux')
  })

  it('reste lisible quand tout est inconnu', () => {
    expect(decrireAppareil(null)).toBe('Appareil inconnu')
    expect(decrireAppareil('')).toBe('Appareil inconnu')
    expect(decrireAppareil('curl/8.0')).toBe('Navigateur inconnu sur appareil inconnu')
  })
})
