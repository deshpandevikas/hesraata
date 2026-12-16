// The counter on the guessing game: it makes the game feel like a game and
// nudges people to finish.
import { describe, it, expect } from 'vitest'
import { guessProgress } from '../../src/lib/guessProgress'

describe('guess counter', () => {
  it('counts answered guesses as the baby wakes up, and cheers when all are done', () => {
    expect(guessProgress([null, null, '', null, null, null, null, null, null])).toBe('Zzz... 0 of 9')
    expect(guessProgress(['girl', null, '', null, '  ', null, null, null, null])).toBe('One eye open. 1 of 9')
    expect(guessProgress(['girl', 3.2, '2027-03-01', 'mom', 'dad', null, null, null, null])).toBe("Now I'm smiling! 5 of 9")
    expect(guessProgress(['girl', 3.2, '2027-03-01', 'mom', 'dad', 'mom', 'amma', 'lots', 'day'])).toBe('All 9! Nice one.')
  })
})
