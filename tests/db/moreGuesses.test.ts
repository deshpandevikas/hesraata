// Slice 9: the four extra guesses (first word, hair, day or night, who will
// spoil the baby more) are saved, and only the offered answers are accepted.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { visitor, loggedIn, uniqueSender, savedEntry , cleanUp } from './helpers'

let admin: SupabaseClient

beforeAll(async () => {
  admin = await loggedIn(`admin-more-${Math.random().toString(36).slice(2, 8)}@example.test`, true)
})

// Leave nothing behind in the local database.
afterAll(cleanUp)

// The same call the public page makes, with the four new answers.
function send(sender: string, extra: Record<string, string | null>) {
  return visitor().rpc('submit_entry', {
    sender_name: sender,
    boy_names: ['Aarav'],
    girl_names: [],
    guess_first_word: null,
    guess_hair: null,
    guess_birth_time: null,
    guess_spoils: null,
    ...extra,
  })
}

describe('more guesses', () => {
  it('an entry with all four new answers is saved, and an admin sees them', async () => {
    const sender = uniqueSender('More')
    const sent = await send(sender, {
      guess_first_word: 'amma',
      guess_hair: 'lots',
      guess_birth_time: 'night',
      guess_spoils: 'dad',
    })
    expect(sent.error).toBeNull()

    const { data, error } = await admin.from('submissions').select('*').eq('sender_name', sender)
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    expect(data![0].guess_first_word).toBe('amma')
    expect(data![0].guess_hair).toBe('lots')
    expect(data![0].guess_birth_time).toBe('night')
    expect(data![0].guess_spoils).toBe('dad')
  })

  it('an answer outside the choices, like first word "ajja", is refused and nothing is saved', async () => {
    const sender = uniqueSender('Ajja')
    const sent = await send(sender, { guess_first_word: 'ajja' })
    expect(sent.error).not.toBeNull()
    expect(await savedEntry(sender)).toHaveLength(0)
  })
})
