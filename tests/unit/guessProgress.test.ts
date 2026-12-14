// The counter on the guessing game: it makes the game feel like a game and
// nudges people to finish.
import { describe, it, expect } from 'vitest'
import { guessProgress } from '../../src/lib/guessProgress'

describe('guess counter', () => {
  it('counts answered guesses out of 10 and cheers when all are done', () => {
    expect(guessProgress([null, null, '', null, null, null, null, null, null, null])).toBe('0 of 10 guessed')
    expect(guessProgress(['girl', 3.2, '2027-03-01', null, '  ', null, null, null, null, null])).toBe('3 of 10 guessed')
    expect(guessProgress(['girl', 3.2, '2027-03-01', 'mom', 'dad', 'mom', 'amma', 'lots', 'day', 'Sleep now'])).toBe('All 10! Nice one.')
  })
})
