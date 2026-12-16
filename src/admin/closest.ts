// "Who guessed closest": once the baby is here, the parents enter the real
// answers and everyone is ranked. One entry per person: their latest send that
// has guesses. Weights are compared in whole grams, never as fractions.
import type { BirthTime, FirstWord, Hair, Parent, Sex } from '../lib/submit'
import { DAY_MS } from '../lib/dates'
import { groupBySender, senderKey, type SavedEntry } from './group'
import type { ParentLabels } from '../settings'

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

// Each person's latest send that has guesses, so someone who sent twice is
// counted once.
export function latestGuesses(entries: SavedEntry[]): SavedEntry[] {
  return groupBySender(entries)
    .map((g) => g.entries.find(guessed))
    .filter((e): e is SavedEntry => e !== undefined)
}

// Highest points first; ties broken by the closer date, then the closer weight.
// People still level after that share a rank.
export function rankGuesses(entries: SavedEntry[], result: BabyResult): Ranked[] {
  const scored = latestGuesses(entries)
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

// ---------------------------------------------------------------- sides

export type SideCounts = { mom: number; dad: number; both: number; none: number }

// How many people came from each side, by each person's latest send.
export function sideCounts(entries: SavedEntry[]): SideCounts {
  const counts: SideCounts = { mom: 0, dad: 0, both: 0, none: 0 }
  for (const g of groupBySender(entries)) counts[g.entries[0].side ?? 'none'] += 1
  return counts
}

const points = (n: number) => `${Number(n.toFixed(1))} point${n === 1 ? '' : 's'}`

// Which side of the family guessed better, by average points per person. Each
// person's side is from their latest send. Skipped when either side has fewer
// than two people, so nobody is singled out; Both and blank count for neither.
export function sideComparison(entries: SavedEntry[], result: BabyResult, parents: ParentLabels): string | null {
  const sideOf = new Map(groupBySender(entries).map((g) => [g.key, g.entries[0].side]))
  const totals = { mom: [] as number[], dad: [] as number[] }
  for (const r of rankGuesses(entries, result)) {
    const side = sideOf.get(senderKey(r.sender))
    if (side === 'mom' || side === 'dad') totals[side].push(r.points)
  }
  if (totals.mom.length < 2 || totals.dad.length < 2) return null
  const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
  const mom = average(totals.mom)
  const dad = average(totals.dad)
  if (Math.abs(mom - dad) < 0.05) return `Both sides guessed equally well: ${points(mom)} each.`
  const [winner, loser, high, low] = mom > dad ? [parents.mom, parents.dad, mom, dad] : [parents.dad, parents.mom, dad, mom]
  return `${winner}'s side guessed better: ${points(high)} each, against ${Number(low.toFixed(1))} for ${loser}'s side.`
}
