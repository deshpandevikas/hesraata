// The private page's summary views: repeats, lists and guesses.
import { describe, it, expect } from 'vitest'
import type { SavedEntry, SavedName } from '../../src/admin/group'
import { repeatedNames, doNotUseList, adviceList, guessTallies, dateGuesses, weightGuesses } from '../../src/admin/views'

let nextId = 0
function entry(overrides: Partial<SavedEntry>): SavedEntry {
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

function boy(name: string): SavedName {
  nextId += 1
  return { id: `n${nextId}`, gender: 'boy', name, starred: false }
}

function girl(name: string): SavedName {
  nextId += 1
  return { id: `n${nextId}`, gender: 'girl', name, starred: false }
}

describe('repeated names', () => {
  it('groups names that sound alike and shows each spelling, but keeps Diya and Divya apart', () => {
    const repeats = repeatedNames([
      entry({ sender_name: 'Asha', names: [boy('Aarav'), girl('Diya')] }),
      entry({ sender_name: 'Ravi', names: [boy('Arav'), girl('Divya')] }),
      entry({ sender_name: 'Meena', names: [boy(' aarav')] }),
    ])

    expect(repeats).toHaveLength(1)
    const spellings = repeats[0].suggestions.map((s) => `${s.sender}: ${s.spelling}`)
    expect(spellings.sort()).toEqual(['Asha: Aarav', 'Meena: aarav', 'Ravi: Arav'])
  })

  it('leaves out a name only one person suggested, even if they sent it twice', () => {
    const repeats = repeatedNames([
      entry({ sender_name: 'Asha', names: [boy('Vihaan')] }),
      entry({ sender_name: 'asha ', names: [boy('Vihaan')] }),
      entry({ sender_name: 'Ravi', names: [girl('Myra')] }),
    ])

    expect(repeats).toHaveLength(0)
  })
})

describe('lists', () => {
  it('collects every "do not use" and advice answer with its sender, skipping blanks, newest first', () => {
    const entries = [
      entry({ sender_name: 'Asha', created_at: '2026-12-01T10:00:00Z', do_not_use: 'Bob', advice: 'Sleep now' }),
      entry({ sender_name: 'Ravi', created_at: '2026-12-03T10:00:00Z', do_not_use: null, advice: 'Take photos' }),
      entry({ sender_name: 'Meena', created_at: '2026-12-02T10:00:00Z', do_not_use: 'Kevin', advice: null }),
    ]

    expect(doNotUseList(entries).map((a) => `${a.sender}: ${a.text}`)).toEqual(['Meena: Kevin', 'Asha: Bob'])
    expect(adviceList(entries).map((a) => `${a.sender}: ${a.text}`)).toEqual(['Ravi: Take photos', 'Asha: Sleep now'])
  })
})

describe('guesses', () => {
  it('counts boy or girl, lookalike and stricter parent, ignoring skipped guesses', () => {
    const tallies = guessTallies([
      entry({ guess_sex: 'girl', guess_looks_like: 'mom', guess_stricter: 'dad' }),
      entry({ guess_sex: 'girl', guess_looks_like: 'dad', guess_stricter: null }),
      entry({ guess_sex: 'boy' }),
      entry({}),
    ])

    expect(tallies.sex).toEqual({ boy: 1, girl: 2 })
    expect(tallies.looksLike).toEqual({ mom: 1, dad: 1 })
    expect(tallies.stricter).toEqual({ mom: 0, dad: 1 })
  })

  it('sorts date guesses by date and weight guesses by weight, with who guessed', () => {
    const entries = [
      entry({ sender_name: 'Asha', guess_date: '2027-03-05', guess_weight_kg: 3.4 }),
      entry({ sender_name: 'Ravi', guess_date: '2027-02-25', guess_weight_kg: 2.9 }),
      entry({ sender_name: 'Meena', guess_date: null, guess_weight_kg: 3.1 }),
    ]

    expect(dateGuesses(entries).map((g) => `${g.sender} ${g.date}`)).toEqual(['Ravi 2027-02-25', 'Asha 2027-03-05'])
    expect(weightGuesses(entries).map((g) => `${g.sender} ${g.kg}`)).toEqual(['Ravi 2.9', 'Meena 3.1', 'Asha 3.4'])
  })
})
