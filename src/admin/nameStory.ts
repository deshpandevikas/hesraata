// "How you got your name", for the keepsake: who suggested the chosen name
// and when, what they said it means, the names starred along the way and
// when each was dropped, and the names people asked us not to use. All from
// data already collected; nothing here is shown on the public page.
import { othersOnly, type SavedEntry } from './group'
import { doNotUseList, soundKey, type Answer } from './views'

// One row of the star history table.
export type StarEvent = { name_id: string; starred: boolean; changed_at: string }

export type Suggestion = { sender: string; spelling: string; created_at: string; meaning: string | null }
export type StarredAlong = { name: string; starredOn: string; droppedOn: string | null }

export type NameStory = {
  name: string
  // Oldest first, so the first is who suggested it first. Empty if nobody did.
  suggestions: Suggestion[]
  starred: StarredAlong[]
  avoided: Answer[]
}

export function nameStory(entries: SavedEntry[], babyName: string, history: StarEvent[]): NameStory {
  const key = soundKey(babyName)
  const oldestFirst = [...entries].sort((a, b) => a.created_at.localeCompare(b.created_at))

  // Everyone who suggested a name that sounds like the chosen one, once each.
  // Our own entries do not count: a name we thought of ourselves was nobody's
  // suggestion.
  const suggestions: Suggestion[] = []
  const seen = new Set<string>()
  for (const e of othersOnly(oldestFirst)) {
    const match = e.names.find((n) => soundKey(n.name) === key)
    const who = e.sender_name.trim().toLowerCase()
    if (!match || seen.has(who)) continue
    seen.add(who)
    suggestions.push({ sender: e.sender_name.trim(), spelling: match.name.trim(), created_at: e.created_at, meaning: e.meaning })
  }

  // Each name ever starred: when it was first starred, and when it was
  // dropped. Names that sound alike are one, so a name counts as dropped only
  // once every spelling of it ended up unstarred; it was dropped when the last
  // of them was unstarred.
  const nameById = new Map(entries.flatMap((e) => e.names.map((n) => [n.id, n.name.trim()] as const)))
  const byName = new Map<string, { name: string; events: StarEvent[] }>()
  for (const event of [...history].sort((a, b) => a.changed_at.localeCompare(b.changed_at))) {
    const name = nameById.get(event.name_id)
    if (!name) continue
    const group = byName.get(soundKey(name)) ?? { name, events: [] }
    group.events.push(event)
    byName.set(soundKey(name), group)
  }
  const starred: StarredAlong[] = []
  for (const { name, events } of byName.values()) {
    const first = events.find((e) => e.starred)
    if (!first) continue
    // The last change of each spelling (each name_id), in time order.
    const lastPerName = new Map<string, StarEvent>()
    for (const e of events) lastPerName.set(e.name_id, e)
    const finals = [...lastPerName.values()]
    const allDropped = finals.every((e) => !e.starred)
    const droppedOn = allDropped ? finals.map((e) => e.changed_at).sort().at(-1)! : null
    starred.push({ name, starredOn: first.changed_at, droppedOn })
  }

  return { name: babyName.trim(), suggestions, starred, avoided: doNotUseList(entries) }
}
