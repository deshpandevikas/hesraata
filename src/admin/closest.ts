// "Who guessed closest": once the baby is here, the parents enter the real
// answers and everyone is ranked. One entry per person: their latest send that
// has guesses.
import type { BirthTime, FirstWord, Hair, Parent, Sex } from '../lib/submit'
import { DAY_MS } from '../lib/dates'
import { weightRange } from '../lib/weight'
import { groupBySender, othersOnly, type SavedEntry } from './group'

export type BabyResult = {
  sex?: Sex
  date?: string
  weightKg?: number
  birthTime?: BirthTime
  hair?: Hair
  looksLike?: Parent
  firstWord?: FirstWord
  stricter?: Parent
  spoils?: Parent
}

export type Ranked = { rank: number; sender: string; points: number; notes: string[] }

function daysApart(a: string, b: string): number {
  return Math.round(Math.abs(new Date(`${a}T12:00:00Z`).getTime() - new Date(`${b}T12:00:00Z`).getTime()) / DAY_MS)
}

// Points: 1 for each this-or-that answer right. Date: 3 exact, 2 within 3
// days, 1 within a week. Weight: 3 for the right range.
function score(e: SavedEntry, r: BabyResult) {
  let points = 0
  const notes: string[] = []
  const same = <T>(guess: T | null | undefined, real: T | undefined, label: string) => {
    if (real === undefined || !guess) return
    if (guess === real) {
      points += 1
      notes.push(label)
    }
  }
  same(e.guess_sex, r.sex, r.sex ?? '')
  same(e.guess_birth_time, r.birthTime, r.birthTime === 'day' ? 'day' : 'night')
  same(e.guess_hair, r.hair, 'hair')
  same(e.guess_looks_like, r.looksLike, 'looks like')
  same(e.guess_first_word, r.firstWord, 'first word')
  same(e.guess_stricter, r.stricter, 'stricter')
  same(e.guess_spoils, r.spoils, 'spoils')

  let dateOff = Infinity
  if (r.date && e.guess_date) {
    dateOff = daysApart(e.guess_date, r.date)
    points += dateOff === 0 ? 3 : dateOff <= 3 ? 2 : dateOff <= 7 ? 1 : 0
    notes.push(dateOff === 0 ? 'exact date' : `${dateOff} day${dateOff === 1 ? '' : 's'} off`)
  }
  // Weight: the right range is worth 3 points, as much as the exact date.
  if (r.weightKg !== undefined && e.guess_weight && e.guess_weight === weightRange(r.weightKg)) {
    points += 3
    notes.push('weight')
  }
  return { points, notes, dateOff }
}

const guessed = (e: SavedEntry) =>
  Boolean(e.guess_sex || e.guess_date || e.guess_weight || e.guess_looks_like || e.guess_stricter ||
    e.guess_first_word || e.guess_hair || e.guess_birth_time || e.guess_spoils)

// Each person's latest send that has guesses, so someone who sent twice is
// counted once. The parents' own entries are left out of every count.
export function latestGuesses(entries: SavedEntry[]): SavedEntry[] {
  return groupBySender(othersOnly(entries))
    .map((g) => g.entries.find(guessed))
    .filter((e): e is SavedEntry => e !== undefined)
}

// Highest points first; ties broken by the closer date.
// People still level after that share a rank.
export function rankGuesses(entries: SavedEntry[], result: BabyResult): Ranked[] {
  const scored = latestGuesses(entries)
    .map((e) => ({ sender: e.sender_name.trim(), ...score(e, result) }))
    .sort((a, b) => b.points - a.points || a.dateOff - b.dateOff || a.sender.localeCompare(b.sender))
  return scored.map((s, i) => {
    const prev = scored[i - 1]
    const level = prev && prev.points === s.points && prev.dateOff === s.dateOff
    return { rank: 0, sender: s.sender, points: s.points, notes: s.notes, level }
  }).map((s, i, all) => {
    let rank = i + 1
    for (let j = i; j > 0 && all[j].level; j--) rank = j
    return { rank, sender: s.sender, points: s.points, notes: s.notes }
  })
}

