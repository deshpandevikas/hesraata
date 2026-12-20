// @vitest-environment happy-dom
// The final round: the half-filled form kept on the phone, the baby trying on
// names, the line on the card, the parents' own entries, the story of the
// name, both keepsake editions, promises kept, and the one-file keepsake.
import { describe, it, expect } from 'vitest'
import { clearDraft, hasContent, loadDraft, loadSent, saveDraft, saveSent } from '../../src/lib/draft'
import { nameReaction, NAME_REACTIONS } from '../../src/lib/babyReplies'
import { cardQuote } from '../../src/lib/predictionCard'
import type { FormValues } from '../../src/lib/submit'
import type { SavedEntry } from '../../src/admin/group'
import { latestGuesses, rankGuesses } from '../../src/admin/closest'
import { repeatedNames } from '../../src/admin/views'
import { nameStory } from '../../src/admin/nameStory'
import { renderKeepsake } from '../../src/admin/keepsake'
import { keepsakeFile } from '../../src/admin/oneFile'
import { renderNotes } from '../../src/admin/summary'

const parents = { mom: 'Mom', dad: 'Dad' }
const due = '2027-03-01'

const form = (overrides: Partial<FormValues> = {}): FormValues => ({
  senderName: 'Asha Rao', boyNames: ['Aarav', '', ''], boyNoIdea: false, girlNames: ['', '', ''], girlNoIdea: false,
  meaning: '', doNotUse: '', guessSex: null, guessDate: null, guessWeight: null,
  guessLooksLike: null, guessStricter: null, advice: '', honeypot: '', ...overrides,
})

let n = 0
function entry(overrides: Partial<SavedEntry>): SavedEntry {
  n += 1
  return {
    id: `e${n}`, created_at: `2026-12-${String(10 + (n % 15)).padStart(2, '0')}T10:00:00Z`, sender_name: `Person ${n}`,
    meaning: null, do_not_use: null, guess_sex: null, guess_date: null, guess_weight: null,
    guess_looks_like: null, guess_stricter: null, advice: null, notes: '', names: [], ...overrides,
  }
}

// A stand-in for the phone's storage.
function memory() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('the half-filled form on the phone', () => {
  it('saves, loads and clears a draft with its language, never the hidden spam field', () => {
    const store = memory()
    saveDraft(form({ guessSex: 'girl', honeypot: 'bot text' }), 'en', store)
    expect([...store.data.values()].join('')).not.toContain('bot text')
    const draft = loadDraft(store)
    expect(draft?.lang).toBe('en')
    expect(draft?.values.guessSex).toBe('girl')
    expect(draft?.values.boyNames[0]).toBe('Aarav')
    clearDraft(store)
    expect(loadDraft(store)).toBeNull()
  })

  it('ignores a copy saved by an older page, and something that is not a draft at all', () => {
    const store = memory()
    store.setItem('hesraata-draft', JSON.stringify({ version: 0, data: { values: {}, lang: 'kn' } }))
    expect(loadDraft(store)).toBeNull()
    store.setItem('hesraata-draft', 'not json')
    expect(loadDraft(store)).toBeNull()
  })

  it('carries on quietly when the phone refuses storage', () => {
    const refusing = {
      getItem: () => { throw new Error('refused') },
      setItem: () => { throw new Error('refused') },
      removeItem: () => { throw new Error('refused') },
    }
    expect(() => saveDraft(form(), 'kn', refusing)).not.toThrow()
    expect(loadDraft(refusing)).toBeNull()
    expect(() => clearDraft(refusing)).not.toThrow()
    expect(() => saveSent(form(), refusing)).not.toThrow()
    expect(loadSent(refusing)).toBeNull()
    expect(loadDraft(null)).toBeNull()
  })

  it('keeps what was sent, separately from the draft', () => {
    const store = memory()
    saveSent(form({ promise: 'story' }), store)
    expect(loadSent(store)?.promise).toBe('story')
    expect(loadDraft(store)).toBeNull()
  })

  it('knows a draft that is only a language choice is empty', () => {
    expect(hasContent(form({ senderName: '', boyNames: ['', '', ''] }))).toBe(false)
    expect(hasContent(form())).toBe(true)
    expect(hasContent(form({ boyNames: [''], guessHair: 'lots' }))).toBe(true)
  })
})

describe('the baby tries on a name', () => {
  it('has three lines, each with the name once, in both languages, one per box', () => {
    expect(NAME_REACTIONS).toHaveLength(3)
    for (let box = 0; box < 3; box++) {
      const line = nameReaction('Diya', box)
      expect(line.en.split('Diya')).toHaveLength(2)
      expect(line.kn?.split('Diya')).toHaveLength(2)
      expect(line.kn).toMatch(/[ಀ-೿]/)
    }
    expect(nameReaction('Aarav', 0).en).toBe("Aarav... Does anyone in our family have that name? I don't know anyone yet!")
    // Starts with a capital, whatever they typed; Kannada has no capitals and is left as is.
    expect(nameReaction('shiva', 0).en).toBe("Shiva... Does anyone in our family have that name? I don't know anyone yet!")
    expect(nameReaction('ದಿಯಾ', 1).kn).toBe('ದಿಯಾ... ಸ್ಪೆಲ್ಲಿಂಗ್ ಏನ್ ಇದರದು? ನನಗ ಇನ್ನೂ ಓದ್ಲಿಕ್ಕೆ ಬರಂಗಿಲ್ಲ!')
    expect(nameReaction('Aarav', 2).kn).toBe('Aarav... ಇನ್ನೊಮ್ಮೆ ಸಾವಕಾಶ ಹೇಳ್ರಿ? ನನಗ ಶಬ್ದ ಎಲ್ಲಾ ಹೊಸಾವ!'')
  })
})

describe('the line from the baby on the card', () => {
  it('talks about them, from their first guess, and calls the parents Amma and Appa', () => {
    expect(cardQuote(form({ guessBirthTime: 'night', guessSex: 'girl' }), 'Ajji', due)).toBe("Ajji thinks I'm a night owl.")
    expect(cardQuote(form({ guessBirthTime: 'day' }), 'Ajji', due)).toBe("Ajji thinks I'm an early bird.")
    expect(cardQuote(form({ guessSex: 'boy' }), 'Kaka', due)).toBe("Kaka thinks I'm a boy.")
    expect(cardQuote(form({ guessHair: 'little' }), 'Asha', due)).toBe("Asha thinks I'll be bald and proud.")
    expect(cardQuote(form({ guessFirstWord: 'appa' }), 'Asha', due)).toBe('Asha thinks my first word will be Appa.')
    expect(cardQuote(form({ guessLooksLike: 'mom' }), 'Asha', due)).toBe("Asha thinks I'll look like Amma.")
    expect(cardQuote(form({ guessSpoils: 'dad' }), 'Asha', due)).toBe('Asha thinks Appa will spoil me most.')
    expect(cardQuote(form({ guessStricter: 'mom' }), 'Asha', due)).toBe('Asha thinks Amma will be the strict one.')
    expect(cardQuote(form({ guessWeight: 'over' }), 'Asha', due)).toBe("Asha thinks I'll be a heavyweight.")
    expect(cardQuote(form({ guessDate: '2027-02-20' }), 'Asha', due)).toBe("Asha thinks I'll come early.")
    expect(cardQuote(form({ guessDate: due }), 'Asha', due)).toBe("Asha thinks I'll be right on time.")
    expect(cardQuote(form({ guessDate: '2027-03-09' }), 'Asha', due)).toBe("Asha thinks I'll come late.")
    expect(cardQuote(form(), 'Asha', due)).toBeNull()
  })
})

describe("the parents' own entries", () => {
  it('are left out of the counts, who guessed closest and the repeats', () => {
    const entries = [
      entry({ sender_name: 'Amma', from_parents: true, guess_sex: 'girl', names: [{ id: 'a', gender: 'boy', name: 'Ved', starred: false }] }),
      entry({ sender_name: 'Kaka', guess_sex: 'boy', names: [{ id: 'b', gender: 'boy', name: 'Ved', starred: false }] }),
    ]
    expect(latestGuesses(entries).map((e) => e.sender_name)).toEqual(['Kaka'])
    expect(rankGuesses(entries, { sex: 'girl' }).map((r) => r.sender)).toEqual(['Kaka'])
    expect(repeatedNames(entries)).toEqual([])
  })
})

describe('how the child got their name', () => {
  const entries = [
    entry({ sender_name: 'Kaka', created_at: '2026-12-21T10:00:00Z', meaning: 'Gift of light', names: [{ id: 'n2', gender: 'girl', name: 'Diyaa', starred: true }] }),
    entry({ sender_name: 'Ajji', created_at: '2026-12-20T10:00:00Z', meaning: 'A lamp', do_not_use: 'Bob', names: [{ id: 'n1', gender: 'girl', name: 'Diya', starred: false }, { id: 'n3', gender: 'girl', name: 'Isha', starred: false }] }),
  ]
  const history = [
    { name_id: 'n3', starred: true, changed_at: '2026-12-22T10:00:00Z' },
    { name_id: 'n3', starred: false, changed_at: '2027-01-05T10:00:00Z' },
    { name_id: 'n2', starred: true, changed_at: '2026-12-23T10:00:00Z' },
  ]

  it('finds who suggested it first, everyone else who did, and the stars along the way', () => {
    const story = nameStory(entries, 'Diya', history)
    expect(story.suggestions.map((s) => s.sender)).toEqual(['Ajji', 'Kaka'])
    expect(story.suggestions.map((s) => s.meaning)).toEqual(['A lamp', 'Gift of light'])
    expect(story.starred).toEqual([
      { name: 'Isha', starredOn: '2026-12-22T10:00:00Z', droppedOn: '2027-01-05T10:00:00Z' },
      { name: 'Diyaa', starredOn: '2026-12-23T10:00:00Z', droppedOn: null },
    ])
    expect(story.avoided.map((a) => a.text)).toEqual(['Bob'])
  })

  it('counts a name as dropped only when every spelling of it ended up unstarred', () => {
    const both = [
      entry({ sender_name: 'Ajji', names: [{ id: 'a1', gender: 'boy', name: 'Aarav', starred: true }] }),
      entry({ sender_name: 'Kaka', names: [{ id: 'a2', gender: 'boy', name: 'Arav', starred: false }] }),
    ]
    const kept = nameStory(both, 'Ved', [
      { name_id: 'a1', starred: true, changed_at: '2026-12-20T10:00:00Z' },
      { name_id: 'a2', starred: true, changed_at: '2026-12-21T10:00:00Z' },
      { name_id: 'a2', starred: false, changed_at: '2026-12-22T10:00:00Z' },
    ])
    expect(kept.starred).toEqual([{ name: 'Aarav', starredOn: '2026-12-20T10:00:00Z', droppedOn: null }])

    const gone = nameStory(both, 'Ved', [
      { name_id: 'a1', starred: true, changed_at: '2026-12-20T10:00:00Z' },
      { name_id: 'a2', starred: true, changed_at: '2026-12-21T10:00:00Z' },
      { name_id: 'a1', starred: false, changed_at: '2026-12-25T10:00:00Z' },
      { name_id: 'a2', starred: false, changed_at: '2026-12-22T10:00:00Z' },
    ])
    expect(gone.starred[0].droppedOn).toBe('2026-12-25T10:00:00Z')
  })

  it('says so when nobody suggested the name, and our own entries do not count as suggesting it', () => {
    expect(nameStory(entries, 'Meera', []).suggestions).toEqual([])
    const ours = entry({ sender_name: 'Amma', from_parents: true, created_at: '2026-12-01T10:00:00Z', names: [{ id: 'm', gender: 'girl', name: 'Meera', starred: false }] })
    expect(nameStory([...entries, ours], 'Meera', []).suggestions).toEqual([])
    const page = renderKeepsake(entries, parents, { announcement: { baby_name: 'Meera', birth_date: '2027-03-02' } })
    expect(page.textContent).toContain('Nobody suggested this name')
  })

  it('opens the keepsake once there is an announcement; the stars only in the private edition', () => {
    const options = { announcement: { baby_name: 'Diya', birth_date: '2027-03-02' }, whyChosen: 'It means light.', starHistory: history }
    const family = renderKeepsake(entries, parents, options).textContent ?? ''
    expect(family).toContain('How you got your name')
    expect(family).toContain('First suggested by Ajji')
    expect(family).toContain('Also suggested by Kaka')
    expect(family).toContain('It means light.')
    expect(family).not.toContain('Names we starred along the way')

    const private_ = renderKeepsake(entries, parents, { ...options, edition: 'private' }).textContent ?? ''
    expect(private_).toContain('Names we starred along the way')
    expect(private_).toContain('dropped January 5th, 2027')

    expect(renderKeepsake(entries, parents).textContent).not.toContain('How you got your name')
  })
})

describe('keepsake editions, our guesses and promises kept', () => {
  const entries = [
    entry({ sender_name: 'Kaka', relation: 'kaka', promise: 'piggyback', promise_kept_on: '2028-03-14', notes: 'loud laugh', guess_sex: 'boy' }),
    entry({ sender_name: 'Maushi', promise: 'story' }),
    entry({ sender_name: 'Amma', from_parents: true, guess_sex: 'girl', guess_hair: 'lots' }),
  ]

  it('prints a kept date, our notes only in the private edition, and our guesses on their own', () => {
    const family = renderKeepsake(entries, parents, { real: { sex: 'girl', hair: 'little' } }).textContent ?? ''
    expect(family).toContain('Kaka will give you a piggyback ride. Kept March 2028.')
    expect(family).toContain('Maushi will tell you a story.')
    expect(family).not.toContain('Maushi will tell you a story. Kept')
    expect(family).not.toContain('loud laugh')
    expect(family).toContain('What Amma and Appa guessed')
    expect(family).toContain('What really happened Girl · hardly any hair')
    // Our guess is not in everyone's count: one boy guess, no girl guesses.
    expect(family).toContain('Boy 1, Girl 0')

    const private_ = renderKeepsake(entries, parents, { edition: 'private' }).textContent ?? ''
    expect(private_).toContain('loud laugh')
  })
})

describe('the keepsake as one file', () => {
  it('holds every entry and links to nothing outside itself', () => {
    const entries = [
      entry({ sender_name: 'Kaka', names: [{ id: 'x', gender: 'boy', name: 'Ved', starred: false }] }),
      entry({ sender_name: 'Ajji', names: [{ id: 'y', gender: 'girl', name: 'Diya', starred: false }] }),
    ]
    const file = keepsakeFile(renderKeepsake(entries, parents), 'Keepsake')
    expect(file.startsWith('<!doctype html>')).toBe(true)
    for (const text of ['Kaka', 'Ajji', 'Ved', 'Diya']) expect(file).toContain(text)
    expect(file).not.toMatch(/https?:/)
    expect(file).not.toMatch(/\b(src|href)=/)
    expect(file).not.toContain('url(')
  })
})

describe('the Notes tab', () => {
  it('says the kept date is for later, only when there are promises', () => {
    const options = { onDownload: () => {}, onKept: () => {}, keepsake: { announcement: null, whyChosen: '', starHistory: [], real: null } }
    const hint = 'Fill in a date once the promise is kept. Leave it empty until then.'
    const withPromise = renderNotes([entry({ sender_name: 'Gouri', promise: 'lullaby' })], parents, options)
    expect(withPromise.textContent).toContain(hint)
    const without = renderNotes([entry({ sender_name: 'Gouri' })], parents, options)
    expect(without.textContent).not.toContain(hint)
  })
})
