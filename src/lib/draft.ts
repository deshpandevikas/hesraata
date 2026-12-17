// What stays on the phone between visits, and never leaves it:
//   the draft: a half-filled form, so a reload or an app switch loses nothing,
//              with the language they were reading;
//   the sent entry: what they last sent, so coming back shows their card.
// Each is stored under one key with a version number, so a copy saved by an
// older page is ignored instead of filling the form wrongly. If the phone
// refuses storage (private browsing), everything carries on without it.
import type { Lang } from './language'
import type { FormValues } from './submit'

const VERSION = 1
const DRAFT_KEY = 'hesraata-draft'
const SENT_KEY = 'hesraata-sent'

// The form without the hidden spam-catching field, which is never stored.
export type StoredValues = Omit<FormValues, 'honeypot'>
export type Draft = { values: StoredValues; lang: Lang }

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function phone(): Store | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function write(key: string, data: unknown, store: Store | null): void {
  try {
    store?.setItem(key, JSON.stringify({ version: VERSION, data }))
  } catch {
    // Storage full or refused: carry on without it.
  }
}

function read<T>(key: string, store: Store | null): T | null {
  try {
    const saved = JSON.parse(store?.getItem(key) ?? 'null')
    return saved && saved.version === VERSION ? (saved.data as T) : null
  } catch {
    return null
  }
}

function remove(key: string, store: Store | null): void {
  try {
    store?.removeItem(key)
  } catch {
    // Nothing to do.
  }
}

function withoutHoneypot(values: FormValues | StoredValues): StoredValues {
  const { honeypot: _, ...rest } = values as FormValues
  return rest
}

export function saveDraft(values: FormValues, lang: Lang, store: Store | null = phone()): void {
  write(DRAFT_KEY, { values: withoutHoneypot(values), lang }, store)
}

export function loadDraft(store: Store | null = phone()): Draft | null {
  return read<Draft>(DRAFT_KEY, store)
}

export function clearDraft(store: Store | null = phone()): void {
  remove(DRAFT_KEY, store)
}

export function saveSent(values: FormValues, store: Store | null = phone()): void {
  write(SENT_KEY, withoutHoneypot(values), store)
}

export function loadSent(store: Store | null = phone()): StoredValues | null {
  return read<StoredValues>(SENT_KEY, store)
}

// True when the draft holds something they typed or picked, not just a
// language choice.
export function hasContent(values: StoredValues): boolean {
  const text = [values.senderName, values.meaning, values.doNotUse, values.advice, ...values.boyNames, ...values.girlNames]
  const picks = [
    values.guessSex, values.guessDate, values.guessWeight, values.guessLooksLike, values.guessStricter,
    values.guessFirstWord, values.guessHair, values.guessBirthTime, values.guessSpoils, values.relation, values.promise,
  ]
  return text.some((t) => t.trim() !== '') || picks.some(Boolean) || values.boyNoIdea || values.girlNoIdea
}
