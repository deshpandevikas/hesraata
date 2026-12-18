// @vitest-environment happy-dom
// The baby hosts the page: it greets people by what it will call them, answers
// every guess, wakes up as they play, and takes a promise. On the private
// page, the two sides of the family are compared.
import { describe, it, expect } from 'vitest'
import { callName, greeting, PROMISES } from '../../src/lib/babyHost'
import { ALL_ANSWERS, babyReply, DEFAULT_REPLY } from '../../src/lib/babyReplies'
import { weightRange } from '../../src/lib/weight'
import { babyMood } from '../../src/lib/guessProgress'
import { cardTitle, predictionLines } from '../../src/lib/predictionCard'
import { cardContent } from '../../src/public/saveCard'
import { renderThanksNote } from '../../src/public/thanks'
import type { FormValues } from '../../src/lib/submit'
import type { SavedEntry } from '../../src/admin/group'
import { promisesList, soundKey } from '../../src/admin/views'
import { renderGuesses } from '../../src/admin/summary'

const parents = { mom: 'Mom', dad: 'Dad' }
const due = '2027-03-01'

const form = (overrides: Partial<FormValues> = {}): FormValues => ({
  senderName: 'Asha Rao', boyNames: ['Aarav'], boyNoIdea: false, girlNames: [], girlNoIdea: false,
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

describe('what the baby will call you', () => {
  it('greets with the relation word, and uses it in the thank-you heading and on the card; otherwise the first name', () => {
    expect(greeting('ajji')).toEqual({ en: 'Hi, Ajji!', kn: 'ಹಾಯ್ ಅಜ್ಜಿ!' })
    expect(callName('ajji', 'Asha')).toEqual({ en: 'Ajji', kn: 'ಅಜ್ಜಿ' })
    expect(callName(null, 'Asha')).toEqual({ en: 'Asha', kn: 'Asha' })

    const withRelation = renderThanksNote(callName('ajji', 'Asha'), () => 0).textContent ?? ''
    expect(withRelation).toContain('ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, ಅಜ್ಜಿ!')
    expect(cardContent(form({ relation: 'ajji', guessSex: 'girl' }), parents, 'Family', '2027-03-01').title).toBe("Ajji's predictions")

    const without = renderThanksNote(callName(null, 'Asha'), () => 0).textContent ?? ''
    expect(without).toContain('ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, Asha!')
    expect(cardContent(form({ guessSex: 'girl' }), parents, 'Family', '2027-03-01').title).toBe("Asha's predictions")
  })
})

describe('the baby answers every guess', () => {
  it('has an English and a Kannada line for every question and answer, and every promise', () => {
    expect(ALL_ANSWERS.length).toBeGreaterThan(15)
    for (const [question, answer] of ALL_ANSWERS) {
      const line = babyReply(question, answer, due)
      expect(line.en.trim(), `${question} = ${answer}`).not.toBe('')
      expect(line.kn?.trim(), `${question} = ${answer}`).toMatch(/[\u0C80-\u0CFF]/)
    }
    for (const p of PROMISES) expect(p.reply.kn, p.value).toMatch(/[\u0C80-\u0CFF]/)
    expect(DEFAULT_REPLY.kn).toMatch(/[\u0C80-\u0CFF]/)
  })

  it('picks the weight and date lines, and puts a real weight in the right range', () => {
    const say = (q: 'weight' | 'date', a: string) => babyReply(q, a, due).en
    // A real weight lands in a range: 2.8 and 3.5 kg are both in the middle.
    expect([2.79, 2.8, 3.5, 3.51].map(weightRange)).toEqual(['under', 'middle', 'middle', 'over'])
    expect(new Set(['under', 'middle', 'over'].map((r) => say('weight', r))).size).toBe(3)
    expect(say('date', '2027-02-28')).toContain('Early')
    expect(say('date', '2027-03-01')).toContain('on time')
    expect(say('date', '2027-03-02')).toContain('Late')
  })

  it('calls the parents Amma and Appa, never by name', () => {
    expect(babyReply('looksLike', 'mom', due).en).toContain('Amma')
    expect(babyReply('spoils', 'dad', due).en).toContain('Appa')
    for (const [question, answer] of ALL_ANSWERS) {
      const line = babyReply(question, answer, due).en
      expect(line).not.toContain('Mom')
      expect(line).not.toContain('Dad')
    }
  })
})

describe('the baby wakes up as they play', () => {
  it('shows the right face at each count, going up and coming back down', () => {
    const faces = [0, 1, 4, 5, 8, 9, 8, 4, 0].map((done) => babyMood(done, 9))
    expect(faces).toEqual(['asleep', 'peeking', 'peeking', 'smiling', 'smiling', 'laughing', 'smiling', 'peeking', 'asleep'])
  })
})

describe('the promise and the card title', () => {
  it('puts the promise on the card and lists each person\'s latest promise, skipping people who picked none', () => {
    const lines = predictionLines(form({ promise: 'story' }), parents)
    expect(lines.map((l) => `${l.label}: ${l.value}`)).toContain('My promise to the baby: a story')

    const list = promisesList([
      entry({ sender_name: 'Aunt', created_at: '2026-12-01T10:00:00Z', promise: 'lullaby' }),
      entry({ sender_name: 'aunt', created_at: '2026-12-05T10:00:00Z', promise: 'story' }),
      entry({ sender_name: 'Aunt', created_at: '2026-12-09T10:00:00Z', promise: null }),
      entry({ sender_name: 'Uncle', promise: null }),
      entry({ sender_name: 'Grandma', promise: 'mischief' }),
    ])
    expect(list.map((p) => `${p.sender}: ${p.text}`).sort()).toEqual(['Aunt: tell you a story', 'Grandma: teach you some mischief'])
  })

  it('builds a title from up to three guesses, in a fixed order', () => {
    expect(cardTitle(form(), parents)).toBeNull()
    expect(cardTitle(form({ guessSex: 'girl' }), parents)).toBe('Team Girl')
    expect(cardTitle(form({ guessSex: 'boy', guessBirthTime: 'night', guessSpoils: 'dad' }), parents)).toBe("Team Boy · Night Owl · Dad's Spoiler Squad")
    expect(cardTitle(form({ guessHair: 'little', guessFirstWord: 'appa', guessWeight: 'over', guessBirthTime: 'day', guessSex: 'girl' }), parents))
      .toBe('Team Girl · Early Bird · Team Appa')
  })
})

describe('fixes from the private page check', () => {
  it('counts each person once on the Guesses tab, by their latest guesses', () => {
    const text = renderGuesses([
      entry({ sender_name: 'Aunt', created_at: '2026-12-01T10:00:00Z', guess_sex: 'boy' }),
      entry({ sender_name: 'aunt', created_at: '2026-12-09T10:00:00Z', guess_sex: 'girl' }),
      entry({ sender_name: 'Uncle', guess_sex: 'girl' }),
    ], parents).textContent ?? ''
    expect(text).toContain('2 people have guessed')
    expect(text).toContain('0 Boy')
    expect(text).toContain('Girl 2')
  })

  it('keeps the Guesses tab to the family\'s guesses, with weight as a three-part bar', () => {
    const tab = renderGuesses([
      entry({ sender_name: 'Aunt', guess_weight: 'under', guess_date: '2027-02-27' }),
      entry({ sender_name: 'Uncle', guess_weight: 'over', guess_date: '2027-03-03' }),
    ], parents)
    const text = tab.textContent ?? ''
    expect(tab.querySelectorAll('.three-part')).toHaveLength(3)
    expect(text).toContain('1 Under 2.8 kg')
    expect(text).toContain('0 2.8 to 3.5 kg')
    expect(text).toContain('1 Over 3.5 kg')
    expect(text).toContain('Middle guess')
    // The after-birth tools live on their own tab now.
    expect(text).not.toContain('Who guessed closest')
    expect(text).not.toContain('Announce the name')
  })

  it('matches a name typed in Kannada with the same name in English letters', () => {
    expect(soundKey('ದಿಯಾ')).toBe(soundKey('Diya'))
    expect(soundKey('ಮೀರಾ')).toBe(soundKey('Meera'))
    expect(soundKey('ಆರವ್')).toBe(soundKey('Aarav'))
    expect(soundKey('ಅನನ್ಯ')).toBe(soundKey('Ananya'))
    expect(soundKey('ದಿಯಾ')).not.toBe(soundKey('Meera'))
  })
})
