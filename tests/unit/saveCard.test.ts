// @vitest-environment happy-dom
// "Save my card" on the thank-you screen: what goes on the picture, and how it
// reaches the phone (share sheet) or laptop (download).
import { describe, it, expect, vi } from 'vitest'
import { cardContent, saveCard } from '../../src/public/saveCard'
import type { FormValues } from '../../src/lib/submit'

const labels = { mom: 'Mom', dad: 'Dad' }

const form: FormValues = {
  senderName: 'Asha Rao',
  boyNames: ['Aarav', ''],
  boyNoIdea: false,
  girlNames: ['Diya'],
  girlNoIdea: false,
  meaning: '',
  doNotUse: '',
  guessSex: 'girl',
  guessDate: null,
  guessWeight: 'middle',
  guessLooksLike: 'mom',
  guessStricter: null,
  advice: '',
  honeypot: '',
}

describe('save my card', () => {
  it('the picture has their names, their guesses, a title and the page heading, with no line twice', () => {
    const c = cardContent(form, labels, 'Family', '2027-03-01')
    expect(c.title).toBe("Asha's predictions")
    expect(c.footer).toBe('Baby Family, coming soon')
    const text = c.lines.map((l) => `${l.label}: ${l.value}`)
    expect(text).toEqual(['Boy names: Aarav', 'Girl names: Diya', 'Boy or girl: Girl', 'Weight: 2.8 to 3.5 kg', 'Looks like: Mom'])

    const namesOnly = cardContent({ ...form, guessSex: null, guessWeight: null, guessLooksLike: null }, labels, 'Family', '2027-03-01')
    expect(namesOnly.title).toBe("Asha's ideas")
    expect(namesOnly.lines.map((l) => l.label)).toEqual(['Boy names', 'Girl names'])
  })

  it('on a phone it opens the share sheet with the picture; elsewhere it downloads; closing the sheet is fine', async () => {
    const blob = new Blob(['png'], { type: 'image/png' })

    const share = vi.fn().mockResolvedValue(undefined)
    const phone = { canShare: () => true, share }
    expect(await saveCard(blob, 'asha-card.png', phone)).toBe('shared')
    const shared = share.mock.calls[0][0] as { files: File[] }
    expect(shared.files[0].name).toBe('asha-card.png')

    const clicked = vi.fn()
    HTMLAnchorElement.prototype.click = clicked
    expect(await saveCard(blob, 'asha-card.png', {}, () => 'blob:test')).toBe('downloaded')
    expect(clicked).toHaveBeenCalled()

    const cancelled = { canShare: () => true, share: vi.fn().mockRejectedValue(new DOMException('no', 'AbortError')) }
    expect(await saveCard(blob, 'asha-card.png', cancelled)).toBe('cancelled')
  })
})
