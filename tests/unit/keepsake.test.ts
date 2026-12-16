// @vitest-environment happy-dom
// The print keepsake: everything people sent, safe to share with family.
import { describe, it, expect } from 'vitest'
import { renderKeepsake } from '../../src/admin/keepsake'
import type { SavedEntry } from '../../src/admin/group'

const labels = { mom: 'Mom', dad: 'Dad' }

describe('keepsake', () => {
  it('shows every name, meaning, "do not use", advice and guess, with typed text kept plain', () => {
    const attack = '<img src=x onerror="window.__hacked = true">'
    const entries: SavedEntry[] = [
      {
        id: 'e1',
        created_at: '2026-12-20T10:00:00Z',
        sender_name: 'Asha',
        meaning: 'Aarav means peaceful',
        do_not_use: 'Bob',
        guess_sex: 'girl',
        guess_date: '2027-03-01',
        guess_weight: 'middle',
        guess_looks_like: 'mom',
        guess_stricter: 'dad',
        advice: 'Sleep now',
        notes: 'our private note',
        names: [
          { id: 'n1', gender: 'boy', name: 'Aarav', starred: true },
          { id: 'n2', gender: 'girl', name: 'Diya', starred: false },
        ],
      },
      {
        id: 'e2',
        created_at: '2026-12-21T10:00:00Z',
        sender_name: attack,
        meaning: null,
        do_not_use: null,
        guess_sex: null,
        guess_date: null,
        guess_weight: null,
        guess_looks_like: null,
        guess_stricter: null,
        advice: null,
        notes: '',
        names: [],
      },
    ]

    const page = renderKeepsake(entries, labels)
    document.body.appendChild(page)
    const text = page.textContent ?? ''

    for (const expected of ['Asha', 'Aarav', 'Diya', 'Aarav means peaceful', 'Bob', 'Sleep now', 'Girl', 'March 1st', '2.8 to 3.5 kg', 'Mom', 'Dad']) {
      expect(text).toContain(expected)
    }
    expect(text).not.toContain('our private note')
    expect(page.querySelector('img')).toBeNull()
    expect(text).toContain(attack)
  })
})
