// Slice 10: three new optional answers (what the baby will call them, whose
// side they are from, a promise to the baby) are saved, only the offered
// values are accepted, and a long name typed in Kannada fits.
import { describe, it, expect, afterAll } from 'vitest'
import { visitor, uniqueSender, savedEntry, cleanUp } from './helpers'

afterAll(cleanUp)

// The same call the public page makes, with the three new answers.
function send(sender: string, extra: Record<string, unknown>) {
  return visitor().rpc('submit_entry', {
    sender_name: sender,
    boy_names: ['Aarav'],
    girl_names: [],
    relation: null,
    side: null,
    promise: null,
    ...extra,
  })
}

const RELATIONS = ['ajja', 'ajji', 'muttajja', 'muttajji', 'kaka', 'kaku', 'maushi', 'mama', 'mami', 'atya', 'anna', 'akka', 'uncle', 'aunty']
const SIDES = ['mom', 'dad', 'both']
const PROMISES = ['lullaby', 'story', 'piggyback', 'mischief']

describe('the baby hosts the page: new answers', () => {
  it('accepts every offered relation, side and promise, refuses anything else, and saves an entry with none of them', async () => {
    for (const [field, values] of [['relation', RELATIONS], ['side', SIDES], ['promise', PROMISES]] as const) {
      for (const value of values) {
        const sender = uniqueSender(`Ok ${field}`)
        const sent = await send(sender, { [field]: value })
        expect(sent.error, `${field} = ${value}`).toBeNull()
        expect((await savedEntry(sender))![0][field]).toBe(value)
      }
      const bad = uniqueSender(`Bad ${field}`)
      expect((await send(bad, { [field]: 'boss' })).error).not.toBeNull()
      expect(await savedEntry(bad)).toHaveLength(0)
    }

    const plain = uniqueSender('None')
    expect((await send(plain, {})).error).toBeNull()
    const saved = (await savedEntry(plain))![0]
    expect([saved.relation, saved.side, saved.promise]).toEqual([null, null, null])
  })

  it('saves a long name typed in Kannada, whose vowel signs count as extra characters', async () => {
    const sender = uniqueSender('Kannada')
    // 25 characters as the database counts them.
    const longName = 'ಶ್ರೀನಿವಾಸಮೂರ್ತಿಪ್ರಸಾದ'
    expect(longName.length).toBeGreaterThan(20)
    const sent = await send(sender, { boy_names: [longName] })
    expect(sent.error).toBeNull()
    expect((await savedEntry(sender))![0].names[0].name).toBe(longName)
  })
})
