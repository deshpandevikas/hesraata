// Turns what someone filled in into what the database receives, and decides
// whether to send it at all.
import { DEADLINE } from '../config'
import { isOpen } from './deadline'
import type { BabyPromise, Relation } from './babyHost'
import type { WeightRange } from './weight'

export type Parent = 'mom' | 'dad'
export type Sex = 'boy' | 'girl'
export type FirstWord = 'amma' | 'appa'
export type Hair = 'lots' | 'little'
export type BirthTime = 'day' | 'night'

export type FormValues = {
  senderName: string
  boyNames: string[]
  boyNoIdea: boolean
  girlNames: string[]
  girlNoIdea: boolean
  meaning: string
  doNotUse: string
  guessSex: Sex | null
  guessDate: string | null
  // null when the slider was never touched.
  guessWeight: WeightRange | null
  guessLooksLike: Parent | null
  guessStricter: Parent | null
  // Added in slice 9; missing means not picked.
  guessFirstWord?: FirstWord | null
  guessHair?: Hair | null
  guessBirthTime?: BirthTime | null
  guessSpoils?: Parent | null
  // Added in slice 10; missing means not picked.
  relation?: Relation | null
  promise?: BabyPromise | null
  advice: string
  // The hidden field. People never see it; spam bots fill it in.
  honeypot: string
}

// Matches the arguments of the submit_entry database function.
export type Entry = {
  sender_name: string
  boy_names: string[]
  girl_names: string[]
  meaning: string | null
  do_not_use: string | null
  guess_sex: Sex | null
  guess_date: string | null
  guess_weight: WeightRange | null
  guess_looks_like: Parent | null
  guess_stricter: Parent | null
  advice: string | null
  guess_first_word: FirstWord | null
  guess_hair: Hair | null
  guess_birth_time: BirthTime | null
  guess_spoils: Parent | null
  relation: Relation | null
  promise: BabyPromise | null
}

// 'full': the database already holds as many entries as it takes (500).
export type SendResult = 'sent' | 'closed' | 'full' | 'error'

export type SendDeps = {
  save: (entry: Entry) => Promise<{ error: unknown }>
  serverNow: () => Promise<Date>
  deadline?: Date
}

function cleanNames(names: string[], noIdea: boolean): string[] {
  if (noIdea) return []
  return names.map((n) => n.trim()).filter((n) => n !== '')
}

function textOrNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function buildEntry(form: FormValues): Entry {
  return {
    sender_name: form.senderName.trim(),
    boy_names: cleanNames(form.boyNames, form.boyNoIdea),
    girl_names: cleanNames(form.girlNames, form.girlNoIdea),
    meaning: textOrNull(form.meaning),
    do_not_use: textOrNull(form.doNotUse),
    guess_sex: form.guessSex,
    guess_date: form.guessDate || null,
    guess_weight: form.guessWeight,
    guess_looks_like: form.guessLooksLike,
    guess_stricter: form.guessStricter,
    advice: textOrNull(form.advice),
    guess_first_word: form.guessFirstWord ?? null,
    guess_hair: form.guessHair ?? null,
    guess_birth_time: form.guessBirthTime ?? null,
    guess_spoils: form.guessSpoils ?? null,
    relation: form.relation ?? null,
    promise: form.promise ?? null,
  }
}

export async function sendEntry(form: FormValues, deps: SendDeps): Promise<SendResult> {
  // A bot filled the hidden field: act normal, save nothing.
  if (form.honeypot.trim() !== '') return 'sent'

  // Trust the server's clock over the phone's. If the server can't be asked,
  // fall back to the phone.
  let now: Date
  try {
    now = await deps.serverNow()
  } catch {
    now = new Date()
  }
  if (!isOpen(now, deps.deadline ?? DEADLINE)) return 'closed'

  const { error } = await deps.save(buildEntry(form))
  if (!error) return 'sent'
  // 54000 is the code submit_entry gives once the entry limit is reached.
  return (error as { code?: string }).code === '54000' ? 'full' : 'error'
}
