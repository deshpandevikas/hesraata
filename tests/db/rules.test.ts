// Database rules for slice 1. Privacy comes first: entries are blind, so a
// visitor must never read anything back.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { visitor, loggedIn, uniqueSender, submitEntry, savedEntry , cleanUp } from './helpers'

let admin: SupabaseClient
let stranger: SupabaseClient

beforeAll(async () => {
  const run = Math.random().toString(36).slice(2, 8)
  admin = await loggedIn(`admin-${run}@example.test`, true)
  stranger = await loggedIn(`stranger-${run}@example.test`, false)
})

// Leave nothing behind in the local database.
afterAll(cleanUp)

describe('privacy', () => {
  it('a visitor cannot read any entries or names, even right after sending one', async () => {
    const v = visitor()
    const sender = uniqueSender('Reader')
    const sent = await submitEntry(v, { sender_name: sender, boy_names: ['Aarav'] })
    expect(sent.error).toBeNull()

    const entries = await v.from('submissions').select('*')
    const names = await v.from('names').select('*')
    expect(entries.data ?? []).toHaveLength(0)
    expect(names.data ?? []).toHaveLength(0)
  })

  it('a visitor cannot change or delete any entry or name', async () => {
    const v = visitor()
    const sender = uniqueSender('Vandal target')
    await submitEntry(v, { sender_name: sender, girl_names: ['Diya'] })
    const [before] = await savedEntry(sender)

    await v.from('submissions').update({ sender_name: 'changed', notes: 'changed' }).eq('id', before.id)
    await v.from('names').update({ name: 'changed', starred: true }).eq('submission_id', before.id)
    await v.from('names').delete().eq('submission_id', before.id)
    await v.from('submissions').delete().eq('id', before.id)

    const [after] = await savedEntry(sender)
    expect(after).toBeDefined()
    expect(after.sender_name).toBe(sender)
    expect(after.notes).toBe('')
    expect(after.names).toHaveLength(1)
    expect(after.names[0].name).toBe('Diya')
    expect(after.names[0].starred).toBe(false)
  })

  it('a logged-in user who is not in the admins table sees nothing', async () => {
    await submitEntry(visitor(), { sender_name: uniqueSender('Hidden'), boy_names: ['Ved'] })

    const entries = await stranger.from('submissions').select('*')
    const names = await stranger.from('names').select('*')
    const admins = await stranger.from('admins').select('*')
    expect(entries.data ?? []).toHaveLength(0)
    expect(names.data ?? []).toHaveLength(0)
    expect(admins.data ?? []).toHaveLength(0)
  })
})

describe('saving entries', () => {
  it('a visitor can send 3 boy and 3 girl names, and an admin sees them on the entry', async () => {
    const sender = uniqueSender('Full')
    const sent = await submitEntry(visitor(), {
      sender_name: sender,
      boy_names: ['Aarav', 'Vihaan', 'Ishaan'],
      girl_names: ['Diya', 'Anika', 'Myra'],
      meaning: 'Aarav means peaceful',
      do_not_use: 'Rumpelstiltskin',
      guess_sex: 'girl',
      guess_date: '2027-03-01',
      guess_weight: 'middle',
      guess_looks_like: 'mom',
      guess_stricter: 'dad',
      advice: 'Sleep now',
    })
    expect(sent.error).toBeNull()

    const { data, error } = await admin.from('submissions').select('*, names(*)').eq('sender_name', sender)
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    const entry = data![0]
    expect(entry.guess_weight).toBe('middle')
    expect(entry.do_not_use).toBe('Rumpelstiltskin')
    const boys = entry.names.filter((n: { gender: string }) => n.gender === 'boy').map((n: { name: string }) => n.name)
    const girls = entry.names.filter((n: { gender: string }) => n.gender === 'girl').map((n: { name: string }) => n.name)
    expect(boys.sort()).toEqual(['Aarav', 'Ishaan', 'Vihaan'])
    expect(girls.sort()).toEqual(['Anika', 'Diya', 'Myra'])
  })

  it('a visitor can send "no idea" for both names, and no name rows are saved', async () => {
    const sender = uniqueSender('Guesser')
    const sent = await submitEntry(visitor(), { sender_name: sender, guess_sex: 'boy' })
    expect(sent.error).toBeNull()

    const saved = await savedEntry(sender)
    expect(saved).toHaveLength(1)
    expect(saved[0].names).toHaveLength(0)
  })

  it('an admin can change stars and notes, but not what the sender wrote', async () => {
    const sender = uniqueSender('Starred')
    await submitEntry(visitor(), { sender_name: sender, boy_names: ['Rohan'] })
    const [entry] = await savedEntry(sender)

    const star = await admin.from('names').update({ starred: true }).eq('id', entry.names[0].id)
    const note = await admin.from('submissions').update({ notes: 'love this' }).eq('id', entry.id)
    expect(star.error).toBeNull()
    expect(note.error).toBeNull()

    await admin.from('submissions').update({ sender_name: 'edited' }).eq('id', entry.id)
    await admin.from('names').update({ name: 'Edited' }).eq('id', entry.names[0].id)

    const [after] = await savedEntry(sender)
    expect(after.notes).toBe('love this')
    expect(after.names[0].starred).toBe(true)
    expect(after.sender_name).toBe(sender)
    expect(after.names[0].name).toBe('Rohan')
  })

  it('a name over 30 letters is refused, and nothing from that entry is saved', async () => {
    const sender = uniqueSender('Long')
    const sent = await submitEntry(visitor(), {
      sender_name: sender,
      boy_names: ['Aarav'],
      girl_names: ['A'.repeat(31)],
    })
    expect(sent.error).not.toBeNull()
    expect(await savedEntry(sender)).toHaveLength(0)
  })

  it('a 4th boy name and a guess other than boy or girl are both refused', async () => {
    const fourBoys = uniqueSender('Four')
    const tooMany = await submitEntry(visitor(), {
      sender_name: fourBoys,
      boy_names: ['Aarav', 'Vihaan', 'Ishaan', 'Rohan'],
    })
    expect(tooMany.error).not.toBeNull()
    expect(await savedEntry(fourBoys)).toHaveLength(0)

    const twins = uniqueSender('Twins')
    const badGuess = await submitEntry(visitor(), { sender_name: twins, guess_sex: 'twins' })
    expect(badGuess.error).not.toBeNull()
    expect(await savedEntry(twins)).toHaveLength(0)
  })
})
