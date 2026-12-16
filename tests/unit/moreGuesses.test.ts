// @vitest-environment happy-dom
// Slice 9: the four extra guesses travel from the form to the prediction
// card, the private page's tallies and the keepsake.
import { describe, it, expect } from 'vitest'
import { buildEntry, type FormValues } from '../../src/lib/submit'
import { predictionLines } from '../../src/lib/predictionCard'
import { guessTallies } from '../../src/admin/views'
import { renderKeepsake } from '../../src/admin/keepsake'
import type { SavedEntry } from '../../src/admin/group'

const labels = { mom: 'Mom', dad: 'Dad' }

const form: FormValues = {
  senderName: 'Asha',
  boyNames: ['Aarav'],
  boyNoIdea: false,
  girlNames: ['Diya'],
  girlNoIdea: false,
  meaning: '',
  doNotUse: '',
  guessSex: null,
  guessDate: null,
  guessWeightKg: null,
  guessLooksLike: null,
  guessStricter: null,
  advice: '',
  honeypot: '',
}

let nextId = 0
function saved(overrides: Partial<SavedEntry>): SavedEntry {
  nextId += 1
  return {
    id: `e${nextId}`,
    created_at: `2026-12-${String(10 + nextId).padStart(2, '0')}T10:00:00Z`,
    sender_name: 'Asha',
    meaning: null,
    do_not_use: null,
    guess_sex: null,
    guess_date: null,
    guess_weight_kg: null,
    guess_looks_like: null,
    guess_stricter: null,
    advice: null,
    notes: '',
    names: [],
    ...overrides,
  }
}

const picked = { guessFirstWord: 'appa', guessHair: 'little', guessBirthTime: 'day', guessSpoils: 'mom' } as const

describe('more guesses', () => {
  it('the form sends the four answers, and leaves them empty when not picked', () => {
    const entry = buildEntry({ ...form, ...picked })
    expect(entry.guess_first_word).toBe('appa')
    expect(entry.guess_hair).toBe('little')
    expect(entry.guess_birth_time).toBe('day')
    expect(entry.guess_spoils).toBe('mom')

    const skipped = buildEntry(form)
    expect(skipped.guess_first_word).toBeNull()
    expect(skipped.guess_hair).toBeNull()
    expect(skipped.guess_birth_time).toBeNull()
    expect(skipped.guess_spoils).toBeNull()
  })

  it('the prediction card shows the four answers when picked', () => {
    const text = predictionLines({ ...form, ...picked }, labels)
      .map((l) => `${l.label}: ${l.value}`)
      .join('\n')
    expect(text).toContain('First word: Appa')
    expect(text).toContain('Hair: Hardly any')
    expect(text).toContain('Born: In the day')
    expect(text).toContain('Spoils the baby more: Mom')
  })

  it('the tallies count each new question, ignoring skipped ones', () => {
    const t = guessTallies([
      saved({ guess_first_word: 'amma', guess_hair: 'lots', guess_birth_time: 'night', guess_spoils: 'dad' }),
      saved({ guess_first_word: 'amma', guess_hair: 'little', guess_birth_time: 'night' }),
      saved({ guess_first_word: 'appa', guess_spoils: 'dad' }),
      saved({}),
    ])
    expect(t.firstWord).toEqual({ amma: 2, appa: 1 })
    expect(t.hair).toEqual({ lots: 1, little: 1 })
    expect(t.birthTime).toEqual({ day: 0, night: 2 })
    expect(t.spoils).toEqual({ mom: 0, dad: 2 })
  })

  it('the keepsake shows the tallies for the new questions', () => {
    const page = renderKeepsake(
      [
        // Two different people: the keepsake counts each person once.
        saved({ sender_name: 'Asha', guess_first_word: 'amma', guess_hair: 'lots', guess_birth_time: 'night', guess_spoils: 'dad' }),
        saved({ sender_name: 'Ravi', guess_first_word: 'appa', guess_birth_time: 'night' }),
      ],
      labels,
    )
    const text = page.textContent ?? ''
    expect(text).toContain('First word: Amma 1, Appa 1')
    expect(text).toContain('Hair: Lots 1, Hardly any 0')
    expect(text).toContain('Born: Day 0, Night 2')
    expect(text).toContain('Spoils the baby more: Mom 0, Dad 1')
  })
})
