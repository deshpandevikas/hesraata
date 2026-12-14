// What the public form sends, and when it refuses to send.
import { describe, it, expect, vi } from 'vitest'
import { buildEntry, sendEntry, type FormValues } from '../../src/lib/submit'

const deadline = new Date('2027-01-16T00:00:00-08:00')

function form(overrides: Partial<FormValues> = {}): FormValues {
  return {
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
    ...overrides,
  }
}

describe('sending an entry', () => {
  it('checks the server clock on submit: phone says Jan 10, server says Jan 17, nothing is sent', async () => {
    vi.setSystemTime(new Date('2027-01-10T12:00:00Z'))
    const save = vi.fn().mockResolvedValue({ error: null })
    const serverNow = vi.fn().mockResolvedValue(new Date('2027-01-17T12:00:00Z'))

    const result = await sendEntry(form(), { save, serverNow, deadline })

    expect(result).toBe('closed')
    expect(save).not.toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('pretends to succeed but sends nothing when the hidden honeypot field is filled', async () => {
    const save = vi.fn().mockResolvedValue({ error: null })
    const serverNow = vi.fn().mockResolvedValue(new Date('2027-01-01T00:00:00Z'))

    const result = await sendEntry(form({ honeypot: 'http://spam.example' }), { save, serverNow, deadline })

    expect(result).toBe('sent')
    expect(save).not.toHaveBeenCalled()
  })

  it('sends no name for a "no idea" side, drops blank extra boxes, and no weight if the slider was not touched', () => {
    const entry = buildEntry(
      form({
        boyNames: ['Aarav', '  ', ''],
        girlNames: ['Diya'],
        girlNoIdea: true,
        guessWeightKg: null,
      }),
    )

    expect(entry.boy_names).toEqual(['Aarav'])
    expect(entry.girl_names).toEqual([])
    expect(entry.guess_weight_kg).toBeNull()
  })
})
