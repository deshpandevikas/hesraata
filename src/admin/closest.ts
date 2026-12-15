// "Who guessed closest": once the baby is here, the parents enter the real
// answers and everyone is ranked. One entry per person: their latest send that
// has guesses. Weights are compared in whole grams, never as fractions.
import type { BirthTime, FirstWord, Hair, Parent, Sex } from '../lib/submit'
import { DAY_MS } from '../lib/dates'
import { groupBySender, type SavedEntry } from './group'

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

const grams = (kg: number) => Math.round(kg * 1000)

function daysApart(a: string, b: string): number {
  return Math.round(Math.abs(new Date(`${a}T12:00:00Z`).getTime() - new Date(`${b}T12:00:00Z`).getTime()) / DAY_MS)
}

// Points: 1 for each this-or-that answer right. Date: 3 exact, 2 within 3
// days, 1 within a week. Weight: 3 within 100 g, 2 within 250 g, 1 within 500 g.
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
  let gramsOff = Infinity
  if (r.weightKg !== undefined && e.guess_weight_kg !== null) {
    gramsOff = Math.abs(grams(Number(e.guess_weight_kg)) - grams(r.weightKg))
    points += gramsOff <= 100 ? 3 : gramsOff <= 250 ? 2 : gramsOff <= 500 ? 1 : 0
    notes.push(gramsOff === 0 ? 'exact weight' : `${(gramsOff / 1000).toFixed(1)} kg off`)
  }
  return { points, notes, dateOff, gramsOff }
}

const guessed = (e: SavedEntry) =>
  Boolean(e.guess_sex || e.guess_date || e.guess_weight_kg !== null || e.guess_looks_like || e.guess_stricter ||
    e.guess_first_word || e.guess_hair || e.guess_birth_time || e.guess_spoils)

// Highest points first; ties broken by the closer date, then the closer weight.
// People still level after that share a rank.
export function rankGuesses(entries: SavedEntry[], result: BabyResult): Ranked[] {
  const scored = groupBySender(entries)
    .map((g) => g.entries.find(guessed))
    .filter((e): e is SavedEntry => e !== undefined)
    .map((e) => ({ sender: e.sender_name.trim(), ...score(e, result) }))
    .sort((a, b) => b.points - a.points || a.dateOff - b.dateOff || a.gramsOff - b.gramsOff || a.sender.localeCompare(b.sender))
  return scored.map((s, i) => {
    const prev = scored[i - 1]
    const level = prev && prev.points === s.points && prev.dateOff === s.dateOff && prev.gramsOff === s.gramsOff
    return { rank: 0, sender: s.sender, points: s.points, notes: s.notes, level }
  }).map((s, i, all) => {
    let rank = i + 1
    for (let j = i; j > 0 && all[j].level; j--) rank = j
    return { rank, sender: s.sender, points: s.points, notes: s.notes }
  })
}
