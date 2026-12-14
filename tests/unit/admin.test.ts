// @vitest-environment happy-dom
// The private page: safe display of what people typed, grouping and filtering.
import { describe, it, expect } from 'vitest'
import { renderEntry, renderSender } from '../../src/admin/render'
import { groupBySender, onlyStarred, type SavedEntry } from '../../src/admin/group'

const labels = { mom: 'Mom', dad: 'Dad' }

function entry(overrides: Partial<SavedEntry>): SavedEntry {
  return {
    id: crypto.randomUUID(),
    created_at: '2026-12-20T10:00:00Z',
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

describe('private page', () => {
  it('shows a hidden script in sender text as plain text, and it never runs', () => {
    const attack = '<img src=x onerror="window.__hacked = true">'
    const card = renderEntry(
      entry({
        sender_name: attack,
        meaning: '<script>window.__hacked = true</script>',
        names: [{ id: 'n1', gender: 'boy', name: '<b>Ravi</b>', starred: false }],
      }),
      labels,
      { onStar: () => {}, onNotes: () => {} },
    )
    document.body.appendChild(card)

    expect(card.querySelector('img')).toBeNull()
    expect(card.querySelector('script')).toBeNull()
    expect(card.querySelector('b')).toBeNull()
    expect(card.textContent).toContain(attack)
    expect((window as unknown as { __hacked?: boolean }).__hacked).toBeUndefined()
  })

  it('groups by sender ignoring capitals and spaces, newest first, and filters to starred names', () => {
    const entries = [
      entry({ sender_name: 'Ravi Mama', created_at: '2026-12-18T10:00:00Z',
        names: [{ id: 'a', gender: 'boy', name: 'Aarav', starred: true }] }),
      entry({ sender_name: 'Asha', created_at: '2026-12-19T10:00:00Z',
        names: [{ id: 'b', gender: 'girl', name: 'Diya', starred: false }] }),
      entry({ sender_name: '  ravi  mama ', created_at: '2026-12-21T10:00:00Z',
        names: [{ id: 'c', gender: 'girl', name: 'Myra', starred: false }] }),
    ]

    const groups = groupBySender(entries)
    expect(groups).toHaveLength(2)
    expect(groups[0].entries).toHaveLength(2)
    expect(groups[0].entries[0].created_at).toBe('2026-12-21T10:00:00Z')
    expect(groups[1].entries[0].sender_name).toBe('Asha')

    const starred = onlyStarred(entries)
    expect(starred).toHaveLength(1)
    expect(starred[0].names.map((n) => n.name)).toEqual(['Aarav'])
  })

  it('tapping a name chip stars it and saves the star; tapping again unstars it', () => {
    const saved: [string, boolean][] = []
    const card = renderEntry(
      entry({ names: [{ id: 'n1', gender: 'girl', name: 'Diya', starred: false }] }),
      labels,
      { onStar: (n, starred) => saved.push([n.name, starred]), onNotes: () => {} },
    )
    const chip = card.querySelector('button[aria-label^="Star Diya"]') as HTMLButtonElement
    chip.click()
    expect(chip.getAttribute('aria-pressed')).toBe('true')
    expect(chip.textContent).toContain('★')
    chip.click()
    expect(chip.getAttribute('aria-pressed')).toBe('false')
    expect(saved).toEqual([['Diya', true], ['Diya', false]])
  })

  it('shows someone who sent twice as one box with both sends, and a single send as a plain card', () => {
    const groups = groupBySender([
      entry({ sender_name: 'Asha', created_at: '2026-12-20T10:00:00Z', names: [{ id: 'a', gender: 'boy', name: 'Aarav', starred: false }] }),
      entry({ sender_name: 'asha ', created_at: '2026-12-19T10:00:00Z', names: [{ id: 'b', gender: 'girl', name: 'Diya', starred: false }] }),
      entry({ sender_name: 'Ravi', names: [{ id: 'c', gender: 'boy', name: 'Kiran', starred: false }] }),
    ])
    const actions = { onStar: () => {}, onNotes: () => {} }
    const asha = renderSender(groups.find((g) => g.key === 'asha')!, labels, actions)
    expect(asha.textContent).toContain('sent 2 times')
    expect(asha.querySelectorAll('.entry')).toHaveLength(2)
    expect(asha.textContent).toContain('Aarav')
    expect(asha.textContent).toContain('Diya')

    const ravi = renderSender(groups.find((g) => g.key === 'ravi')!, labels, actions)
    expect(ravi.textContent).not.toContain('sent')
    expect(ravi.querySelectorAll('.entry')).toHaveLength(1)
  })
})
