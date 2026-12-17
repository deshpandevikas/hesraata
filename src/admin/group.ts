// Shapes the saved entries for the private page.
import type { BirthTime, FirstWord, Hair, Parent, Sex } from '../lib/submit'
import type { BabyPromise, Relation } from '../lib/babyHost'
import type { WeightRange } from '../lib/weight'

export type SavedName = { id: string; gender: Sex; name: string; starred: boolean }

export type SavedEntry = {
  id: string
  created_at: string
  sender_name: string
  meaning: string | null
  do_not_use: string | null
  guess_sex: Sex | null
  guess_date: string | null
  guess_weight: WeightRange | null
  guess_looks_like: Parent | null
  guess_stricter: Parent | null
  // Added in slice 9; older rows and fixtures may not have them.
  guess_first_word?: FirstWord | null
  guess_hair?: Hair | null
  guess_birth_time?: BirthTime | null
  guess_spoils?: Parent | null
  // Added in slice 10.
  relation?: Relation | null
  promise?: BabyPromise | null
  // Added in the final round: the parents' own entries, and when a promise was kept.
  from_parents?: boolean
  promise_kept_on?: string | null
  advice: string | null
  notes: string
  names: SavedName[]
}

export type SenderGroup = { key: string; displayName: string; entries: SavedEntry[] }

// "  Ravi  Mama " and "ravi mama" are the same sender.
export function senderKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

function newestFirst(a: SavedEntry, b: SavedEntry): number {
  return b.created_at.localeCompare(a.created_at)
}

// One group per sender, each group's entries newest first, and the group with
// the newest entry first.
export function groupBySender(entries: SavedEntry[]): SenderGroup[] {
  const groups = new Map<string, SavedEntry[]>()
  for (const e of [...entries].sort(newestFirst)) {
    const key = senderKey(e.sender_name)
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  return [...groups.entries()].map(([key, list]) => ({
    key,
    displayName: list[0].sender_name.trim(),
    entries: list,
  }))
}

// Everyone's entries except the parents' own, for the scores and repeats.
export function othersOnly(entries: SavedEntry[]): SavedEntry[] {
  return entries.filter((e) => !e.from_parents)
}

// Entries that have at least one starred name, keeping only those names.
export function onlyStarred(entries: SavedEntry[]): SavedEntry[] {
  return entries
    .map((e) => ({ ...e, names: e.names.filter((n) => n.starred) }))
    .filter((e) => e.names.length > 0)
}
