// Summary views for the private page: repeated names, the funny lists, and
// the guesses.
import type { BirthTime, FirstWord, Hair, Parent, Sex } from '../lib/submit'
import { senderKey, type SavedEntry } from './group'

// ---------------------------------------------------------------- repeats

// A rough "sounds like" key for Indian names written in English, so that
// Aarav and Arav, or Ishaan and Ishan, land together. Each rule folds two
// common spellings of the same sound into one.
export function soundKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/w/g, 'v') // Wihaan / Vihaan
    .replace(/ee/g, 'i') // Preeti / Priti
    .replace(/oo/g, 'u') // Pooja / Puja
    .replace(/([bdgkpt])h/g, '$1') // Siddharth / Sidharth, Bhavya / Bavya
    .replace(/sh/g, 's') // Ishaan / Isaan
    .replace(/(.)\1+/g, '$1') // Aarav / Arav, Anna / Ana
    .replace(/h$/g, '') // Rishabh / Rishab
}

export type Suggestion = { sender: string; spelling: string; gender: Sex }
export type RepeatedName = { name: string; suggestions: Suggestion[] }

// Names that two or more different people suggested, most popular first.
export function repeatedNames(entries: SavedEntry[]): RepeatedName[] {
  const groups = new Map<string, Map<string, Suggestion>>()
  for (const e of entries) {
    for (const n of e.names) {
      const key = soundKey(n.name)
      if (!key) continue
      const bySender = groups.get(key) ?? new Map<string, Suggestion>()
      const who = senderKey(e.sender_name)
      // One suggestion per person, even if they sent the name twice.
      if (!bySender.has(who)) {
        bySender.set(who, { sender: e.sender_name.trim(), spelling: n.name.trim(), gender: n.gender })
      }
      groups.set(key, bySender)
    }
  }
  return [...groups.values()]
    .filter((bySender) => bySender.size >= 2)
    .map((bySender) => {
      const suggestions = [...bySender.values()]
      return { name: mostCommonSpelling(suggestions), suggestions }
    })
    .sort((a, b) => b.suggestions.length - a.suggestions.length || a.name.localeCompare(b.name))
}

function mostCommonSpelling(suggestions: Suggestion[]): string {
  const counts = new Map<string, number>()
  for (const s of suggestions) {
    const tidy = s.spelling.charAt(0).toUpperCase() + s.spelling.slice(1).toLowerCase()
    counts.set(tidy, (counts.get(tidy) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
}

// ---------------------------------------------------------------- lists

export type Answer = { sender: string; text: string; created_at: string }

function answers(entries: SavedEntry[], pick: (e: SavedEntry) => string | null): Answer[] {
  return entries
    .filter((e) => (pick(e) ?? '').trim() !== '')
    .map((e) => ({ sender: e.sender_name.trim(), text: pick(e)!.trim(), created_at: e.created_at }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export const doNotUseList = (entries: SavedEntry[]) => answers(entries, (e) => e.do_not_use)
export const adviceList = (entries: SavedEntry[]) => answers(entries, (e) => e.advice)

// ---------------------------------------------------------------- guesses

export type Tallies = {
  sex: Record<Sex, number>
  looksLike: Record<Parent, number>
  stricter: Record<Parent, number>
  firstWord: Record<FirstWord, number>
  hair: Record<Hair, number>
  birthTime: Record<BirthTime, number>
  spoils: Record<Parent, number>
}

export function guessTallies(entries: SavedEntry[]): Tallies {
  const t: Tallies = {
    sex: { boy: 0, girl: 0 },
    looksLike: { mom: 0, dad: 0 },
    stricter: { mom: 0, dad: 0 },
    firstWord: { amma: 0, appa: 0 },
    hair: { lots: 0, little: 0 },
    birthTime: { day: 0, night: 0 },
    spoils: { mom: 0, dad: 0 },
  }
  for (const e of entries) {
    if (e.guess_sex) t.sex[e.guess_sex] += 1
    if (e.guess_looks_like) t.looksLike[e.guess_looks_like] += 1
    if (e.guess_stricter) t.stricter[e.guess_stricter] += 1
    if (e.guess_first_word) t.firstWord[e.guess_first_word] += 1
    if (e.guess_hair) t.hair[e.guess_hair] += 1
    if (e.guess_birth_time) t.birthTime[e.guess_birth_time] += 1
    if (e.guess_spoils) t.spoils[e.guess_spoils] += 1
  }
  return t
}

export function dateGuesses(entries: SavedEntry[]): { sender: string; date: string }[] {
  return entries
    .filter((e) => e.guess_date)
    .map((e) => ({ sender: e.sender_name.trim(), date: e.guess_date! }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function weightGuesses(entries: SavedEntry[]): { sender: string; kg: number }[] {
  return entries
    .filter((e) => e.guess_weight_kg !== null)
    .map((e) => ({ sender: e.sender_name.trim(), kg: Number(e.guess_weight_kg) }))
    .sort((a, b) => a.kg - b.kg)
}
