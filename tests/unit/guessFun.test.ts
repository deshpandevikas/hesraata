// The private page's fun parts: the family's verdict, who guessed closest
// once the baby is here, and names more than one person suggested.
import { describe, it, expect } from 'vitest'
import type { SavedEntry, SavedName } from '../../src/admin/group'
import { familyVerdict, onlyRepeated, repeatCounts, soundKey } from '../../src/admin/views'
import { rankGuesses } from '../../src/admin/closest'

const parents = { mom: 'Mom', dad: 'Dad' }
let n = 0
function entry(overrides: Partial<SavedEntry>): SavedEntry {
  n += 1
  return {
    id: `e${n}`, created_at: `2026-12-${String(10 + n).padStart(2, '0')}T10:00:00Z`, sender_name: 'Aunt',
    meaning: null, do_not_use: null, guess_sex: null, guess_date: null, guess_weight_kg: null,
    guess_looks_like: null, guess_stricter: null, advice: null, notes: '', names: [], ...overrides,
  }
}
const name = (gender: 'boy' | 'girl', text: string): SavedName => ({ id: `n${(n += 1)}`, gender, name: text, starred: false })

describe('guessing game, private side', () => {
  it('sums up the most popular answers in one sentence, and lists ties as too close to call', () => {
    const v = familyVerdict([
      entry({ sender_name: 'Aunt', guess_sex: 'girl', guess_birth_time: 'night', guess_looks_like: 'dad', guess_hair: 'lots' }),
      entry({ sender_name: 'Uncle', guess_sex: 'girl', guess_birth_time: 'night', guess_looks_like: 'dad', guess_hair: 'little' }),
      entry({ sender_name: 'Grandma', guess_sex: 'boy', guess_stricter: 'mom' }),
      entry({ sender_name: 'Cousin', names: [name('boy', 'Aarav')] }),
    ], parents)
    expect(v.guessers).toBe(3)
    expect(v.sentence).toContain('a girl')
    expect(v.sentence).toContain('looks like Dad')
    expect(v.sentence).toContain('born at night')
    expect(v.sentence).toContain('Mom is the strict one')
    expect(v.sentence).not.toContain('hair')
    expect(v.tooClose).toContain('hair')
  })

  it('ranks each person by their latest guesses against the real answers, ignoring answers not known yet', () => {
    const ranked = rankGuesses([
      entry({ sender_name: 'Aunt', created_at: '2026-12-01T10:00:00Z', guess_sex: 'girl', guess_date: '2027-03-01', guess_weight_kg: 3.2, guess_birth_time: 'night' }),
      entry({ sender_name: 'aunt ', created_at: '2026-12-20T10:00:00Z', guess_sex: 'girl', guess_date: '2027-03-02', guess_weight_kg: 3.1, guess_birth_time: 'night', guess_stricter: 'dad' }),
      entry({ sender_name: 'Uncle', created_at: '2026-12-05T10:00:00Z', guess_sex: 'boy', guess_date: '2027-02-25', guess_weight_kg: 3.6 }),
      entry({ sender_name: 'Cousin', names: [name('girl', 'Diya')] }),
    ], { sex: 'girl', date: '2027-03-01', weightKg: 3.2, birthTime: 'night' })

    // Latest send only: 1 (girl) + 2 (one day off) + 3 (0.1 kg off) + 1 (night) = 7.
    expect(ranked.map((r) => [r.rank, r.sender, r.points])).toEqual([[1, 'aunt', 7], [2, 'Uncle', 2]])
    expect(ranked[0].notes).toContain('1 day off')
    expect(ranked[1].notes).toContain('0.4 kg off')
  })

  it('counts names more than one person suggested, and filters to just those', () => {
    const entries = [
      entry({ sender_name: 'Aunt', names: [name('boy', 'Aarav'), name('girl', 'Diya')] }),
      entry({ sender_name: 'Uncle', names: [name('boy', 'Arav')] }),
    ]
    expect(repeatCounts(entries).get(soundKey('Aarav'))).toBe(2)
    expect(repeatCounts(entries).has(soundKey('Diya'))).toBe(false)
    const only = onlyRepeated(entries)
    expect(only.flatMap((e) => e.names.map((x) => x.name))).toEqual(['Aarav', 'Arav'])
  })
})
