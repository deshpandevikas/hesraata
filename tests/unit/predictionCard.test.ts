// The thank-you screen shows a card the sender can screenshot.
import { describe, it, expect } from 'vitest'
import { predictionLines } from '../../src/lib/predictionCard'
import type { FormValues } from '../../src/lib/submit'

const labels = { mom: 'Mom', dad: 'Dad' }

const base: FormValues = {
  senderName: 'Asha',
  boyNames: ['Aarav'],
  boyNoIdea: false,
  girlNames: ['Diya'],
  girlNoIdea: false,
  meaning: '',
  doNotUse: '',
  guessSex: null,
  guessDate: null,
  guessWeight: null,
  guessLooksLike: null,
  guessStricter: null,
  advice: '',
  honeypot: '',
}

describe('prediction card', () => {
  it('shows their guesses, or their names if they skipped every guess', () => {
    const withGuesses = predictionLines(
      { ...base, guessSex: 'girl', guessWeight: 'middle', guessLooksLike: 'mom' },
      labels,
    )
    const text = withGuesses.map((l) => `${l.label}: ${l.value}`).join('\n')
    expect(text).toContain('Girl')
    expect(text).toContain('2.8 to 3.5 kg')
    expect(text).toContain('Mom')

    const noGuesses = predictionLines(base, labels)
    const names = noGuesses.map((l) => l.value).join(' ')
    expect(names).toContain('Aarav')
    expect(names).toContain('Diya')
  })
})
