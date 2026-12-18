// Summary views for the private page: repeated names, the lists, and
// the guesses.
import type { BirthTime, FirstWord, Hair, Parent, Sex } from '../lib/submit'
import type { ParentLabels } from '../settings'
import { groupBySender, othersOnly, senderKey, type SavedEntry, type SavedName } from './group'
import { PROMISES } from '../lib/babyHost'
import type { WeightRange } from '../lib/weight'

// ---------------------------------------------------------------- repeats

// A rough "sounds like" key for Indian names written in English, so that
// Aarav and Arav, or Ishaan and Ishan, land together. Each rule folds two
// common spellings of the same sound into one.
export function soundKey(name: string): string {
  return toLatin(name.normalize('NFC'))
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

// A rough spelling in English letters for a name typed in Kannada, so that
// ದಿಯಾ (diyaa) and Diya land together once the rules above fold them.
// Each consonant carries an "a" unless a vowel sign or the joining mark follows.
const KN_VOWELS: Record<string, string> = {
  'ಅ': 'a', 'ಆ': 'aa', 'ಇ': 'i', 'ಈ': 'ii', 'ಉ': 'u', 'ಊ': 'uu', 'ಋ': 'ru',
  'ಎ': 'e', 'ಏ': 'e', 'ಐ': 'ai', 'ಒ': 'o', 'ಓ': 'o', 'ಔ': 'au',
}
const KN_SIGNS: Record<string, string> = {
  'ಾ': 'aa', 'ಿ': 'i', 'ೀ': 'ii', 'ು': 'u', 'ೂ': 'uu', 'ೃ': 'ru',
  'ೆ': 'e', 'ೇ': 'e', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'o', 'ೌ': 'au', '್': '',
}
const KN_CONSONANTS: Record<string, string> = {
  'ಕ': 'k', 'ಖ': 'kh', 'ಗ': 'g', 'ಘ': 'gh', 'ಙ': 'n', 'ಚ': 'ch', 'ಛ': 'chh', 'ಜ': 'j', 'ಝ': 'jh', 'ಞ': 'n',
  'ಟ': 't', 'ಠ': 'th', 'ಡ': 'd', 'ಢ': 'dh', 'ಣ': 'n', 'ತ': 't', 'ಥ': 'th', 'ದ': 'd', 'ಧ': 'dh', 'ನ': 'n',
  'ಪ': 'p', 'ಫ': 'ph', 'ಬ': 'b', 'ಭ': 'bh', 'ಮ': 'm', 'ಯ': 'y', 'ರ': 'r', 'ಱ': 'r', 'ಲ': 'l', 'ವ': 'v',
  'ಶ': 'sh', 'ಷ': 'sh', 'ಸ': 's', 'ಹ': 'h', 'ಳ': 'l', 'ೞ': 'l',
}

function toLatin(name: string): string {
  const chars = [...name]
  let out = ''
  chars.forEach((c, i) => {
    const next = chars[i + 1] ?? ''
    if (c in KN_CONSONANTS) out += KN_CONSONANTS[c] + (next in KN_SIGNS ? '' : 'a')
    else if (c in KN_SIGNS) out += KN_SIGNS[c]
    else if (c in KN_VOWELS) out += KN_VOWELS[c]
    // The nasal dot: "m" before p, ph, b, bh or m, otherwise "n" (Ananya, Shambhavi).
    else if (c === 'ಂ') out += 'ಪಫಬಭಮ'.includes(next) && next ? 'm' : 'n'
    else out += c
  })
  return out
}

export type Suggestion = { sender: string; spelling: string; gender: Sex }
export type RepeatedName = { name: string; suggestions: Suggestion[] }

// Names that two or more different people suggested, most popular first.
// The parents' own entries do not count.
export function repeatedNames(entries: SavedEntry[]): RepeatedName[] {
  const groups = new Map<string, Map<string, Suggestion>>()
  for (const e of othersOnly(entries)) {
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
  weight: Record<WeightRange, number>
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
    weight: { under: 0, middle: 0, over: 0 },
  }
  for (const e of entries) {
    if (e.guess_sex) t.sex[e.guess_sex] += 1
    if (e.guess_looks_like) t.looksLike[e.guess_looks_like] += 1
    if (e.guess_stricter) t.stricter[e.guess_stricter] += 1
    if (e.guess_first_word) t.firstWord[e.guess_first_word] += 1
    if (e.guess_hair) t.hair[e.guess_hair] += 1
    if (e.guess_birth_time) t.birthTime[e.guess_birth_time] += 1
    if (e.guess_spoils) t.spoils[e.guess_spoils] += 1
    if (e.guess_weight) t.weight[e.guess_weight] += 1
  }
  return t
}

export function dateGuesses(entries: SavedEntry[]): { sender: string; date: string }[] {
  return entries
    .filter((e) => e.guess_date)
    .map((e) => ({ sender: e.sender_name.trim(), date: e.guess_date! }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

// ---------------------------------------------------------------- family verdict

export type Verdict = { sentence: string; tooClose: string[]; guessers: number }

function hasGuess(e: SavedEntry): boolean {
  return Boolean(
    e.guess_sex || e.guess_date || e.guess_weight || e.guess_looks_like || e.guess_stricter ||
      e.guess_first_word || e.guess_hair || e.guess_birth_time || e.guess_spoils,
  )
}

// The winning side of a this-or-that question, or 'tie', or null if nobody answered.
function winner<K extends string>(counts: Record<K, number>): K | 'tie' | null {
  const [a, b] = Object.keys(counts) as K[]
  if (counts[a] === 0 && counts[b] === 0) return null
  if (counts[a] === counts[b]) return 'tie'
  return counts[a] > counts[b] ? a : b
}

// The most popular answers as one playful sentence. Ties are left out of the
// sentence and listed as too close to call.
export function familyVerdict(entries: SavedEntry[], parents: ParentLabels): Verdict {
  const t = guessTallies(entries)
  const tooClose: string[] = []
  const pick = <K extends string>(label: string, counts: Record<K, number>): K | null => {
    const w = winner(counts)
    if (w === 'tie') tooClose.push(label)
    return w === 'tie' ? null : w
  }
  const sex = pick('boy or girl', t.sex)
  const looks = pick('looks like', t.looksLike)
  const time = pick('day or night', t.birthTime)
  const hair = pick('hair', t.hair)
  const word = pick('first word', t.firstWord)
  const strict = pick('stricter parent', t.stricter)
  const spoils = pick('who spoils', t.spoils)

  const baby = [
    (sex ? `a ${sex}` : 'a baby') + (looks ? ` who looks like ${parents[looks]}` : ''),
    time && (time === 'day' ? 'born in the day' : 'born at night'),
    hair && (hair === 'lots' ? 'with lots of hair' : 'with hardly any hair'),
  ].filter(Boolean).join(', ')
  const rest = [
    word && `First word: ${word === 'amma' ? 'Amma' : 'Appa'}.`,
    strict && `${parents[strict]} is the strict one.`,
    spoils && `${parents[spoils]} will do the spoiling.`,
  ].filter(Boolean).join(' ')
  return { sentence: `The family says: ${baby}. ${rest}`.trim(), tooClose, guessers: entries.filter(hasGuess).length }
}

// ---------------------------------------------------------------- repeats on the Names tab

// How many different people suggested each name, keyed by its sound-alike key.
// Only names from two or more people are included.
export function repeatCounts(entries: SavedEntry[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const r of repeatedNames(entries)) counts.set(soundKey(r.name), r.suggestions.length)
  return counts
}

// Every starred name once (ignoring capitals), oldest suggestion first.
export function shortlist(entries: SavedEntry[]): SavedName[] {
  const seen = new Set<string>()
  const out: SavedName[] = []
  for (const e of [...entries].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    for (const n of e.names) {
      const key = n.name.trim().toLowerCase()
      if (n.starred && !seen.has(key)) {
        seen.add(key)
        out.push(n)
      }
    }
  }
  return out
}

// ---------------------------------------------------------------- date and weight in one line

export type Spread<T> = { middle: T; first: T; last: T } | null

function spread<T>(sorted: T[]): Spread<T> {
  if (sorted.length === 0) return null
  return { middle: sorted[Math.floor((sorted.length - 1) / 2)], first: sorted[0], last: sorted[sorted.length - 1] }
}

// The middle guess and the range, for the birth date.
export function middleGuesses(entries: SavedEntry[]): { date: Spread<string> } {
  return { date: spread(dateGuesses(entries).map((d) => d.date)) }
}

// "1 entry", "2 entries".
export function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

// ---------------------------------------------------------------- promises

// "When you meet the baby, you will...": each person's latest promise, skipping people who
// never picked one. `entry` is the send it came from, where the date it was
// kept is saved.
export type PromiseAnswer = Answer & { entry: SavedEntry; keptOn: string | null }

export function promisesList(entries: SavedEntry[]): PromiseAnswer[] {
  const out: PromiseAnswer[] = []
  for (const g of groupBySender(entries)) {
    const latest = g.entries.find((e) => e.promise)
    const promise = PROMISES.find((p) => p.value === latest?.promise)
    if (promise && latest) {
      out.push({ sender: g.displayName, text: promise.text, created_at: latest.created_at, entry: latest, keptOn: latest.promise_kept_on ?? null })
    }
  }
  return out
}
