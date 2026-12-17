// The print keepsake: every entry on one page, laid out to print or save as
// a PDF. Two editions from the same page:
//   family:  safe to share, so no stars and no notes;
//   private: for the child, adding the names starred along the way and our
//            notes on each entry.
// Once the announcement exists, it opens with how the child got their name.
// The parents' own entries get their own section, out of everyone's counts.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { adviceList, count, doNotUseList, guessTallies, promisesList } from './views'
import { latestGuesses, type BabyResult } from './closest'
import { RELATIONS } from '../lib/babyHost'
import { WEIGHT_RANGES, weightText } from '../lib/weight'
import { nameStory, type StarEvent } from './nameStory'

export type Edition = 'family' | 'private'

// The parts of the announcement the keepsake uses.
export type KeepsakeAnnouncement = { baby_name: string; birth_date: string }

export type KeepsakeOptions = {
  edition?: Edition
  announcement?: KeepsakeAnnouncement | null
  // "Why we chose this name", written by the parents.
  whyChosen?: string
  starHistory?: StarEvent[]
  // The real answers entered on "The baby is here!", if any.
  real?: BabyResult | null
}

function oldestFirst(entries: SavedEntry[]): SavedEntry[] {
  return [...entries].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

// "March 2028" for a date written YYYY-MM-DD.
function monthYear(isoDate: string): string {
  return new Date(`${isoDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

// "December 20th, 2026" for a moment saved by the database.
function dayOf(iso: string): string {
  return `${longCalendarDate(iso.slice(0, 10))}, ${iso.slice(0, 4)}`
}

function guessLine(e: SavedEntry, parents: ParentLabels): string {
  return [
    e.guess_sex && (e.guess_sex === 'boy' ? 'Boy' : 'Girl'),
    e.guess_date && longCalendarDate(e.guess_date),
    e.guess_weight && weightText(e.guess_weight),
    e.guess_looks_like && `looks like ${parents[e.guess_looks_like]}`,
    e.guess_stricter && `${parents[e.guess_stricter]} is stricter`,
    e.guess_first_word && `first word ${e.guess_first_word === 'amma' ? 'Amma' : 'Appa'}`,
    e.guess_hair && (e.guess_hair === 'lots' ? 'lots of hair' : 'hardly any hair'),
    e.guess_birth_time && (e.guess_birth_time === 'day' ? 'born in the day' : 'born at night'),
    e.guess_spoils && `${parents[e.guess_spoils]} spoils the baby more`,
  ]
    .filter(Boolean)
    .join(' · ')
}

// What really happened, in the same words as a guess line.
function realLine(r: BabyResult, parents: ParentLabels): string {
  return [
    r.sex && (r.sex === 'boy' ? 'Boy' : 'Girl'),
    r.date && longCalendarDate(r.date),
    r.weightKg !== undefined && `${Number(r.weightKg.toFixed(2))} kg`,
    r.looksLike && `looks like ${parents[r.looksLike]}`,
    r.stricter && `${parents[r.stricter]} is stricter`,
    r.firstWord && `first word ${r.firstWord === 'amma' ? 'Amma' : 'Appa'}`,
    r.hair && (r.hair === 'lots' ? 'lots of hair' : 'hardly any hair'),
    r.birthTime && (r.birthTime === 'day' ? 'born in the day' : 'born at night'),
    r.spoils && `${parents[r.spoils]} spoils the baby more`,
  ]
    .filter(Boolean)
    .join(' · ')
}

function keepsakeEntry(e: SavedEntry, parents: ParentLabels, edition: Edition): HTMLElement {
  const boys = e.names.filter((n) => n.gender === 'boy').map((n) => n.name)
  const girls = e.names.filter((n) => n.gender === 'girl').map((n) => n.name)
  const guesses = guessLine(e, parents)
  return h('article', { class: 'ks-entry' },
    // With what the baby will call them, if they picked it: "Asha (Maushi)".
    h('h3', { text: [e.sender_name, RELATIONS.find((r) => r.value === e.relation)?.en].filter(Boolean).join(' (') + (e.relation ? ')' : '') }),
    boys.length > 0 && h('p', {}, h('span', { class: 'ks-label', text: 'Boy ' }), boys.join(', ')),
    girls.length > 0 && h('p', {}, h('span', { class: 'ks-label', text: 'Girl ' }), girls.join(', ')),
    e.meaning && h('p', { class: 'ks-meaning', text: e.meaning }),
    guesses && h('p', { class: 'ks-guesses', text: guesses }),
    edition === 'private' && e.notes.trim() !== '' && h('p', { class: 'ks-note' }, h('span', { class: 'ks-label', text: 'Our note ' }), e.notes),
  )
}

// The first page once the name is chosen.
function storyPage(entries: SavedEntry[], a: KeepsakeAnnouncement, options: KeepsakeOptions): HTMLElement {
  const story = nameStory(entries, a.baby_name, options.starHistory ?? [])
  const [first, ...others] = story.suggestions
  const meanings = story.suggestions.filter((s) => s.meaning && s.meaning.trim() !== '')
  return h('section', { class: 'ks-story' },
    h('p', { class: 'game-kicker', text: 'How you got your name' }),
    h('h1', { class: 'ks-story-name', text: story.name }),
    h('p', { class: 'muted', text: `Born ${dayOf(a.birth_date)}` }),
    first
      ? h('p', {}, `First suggested by `, h('strong', { text: first.sender }), ` on ${dayOf(first.created_at)}`,
          first.spelling.toLowerCase() !== story.name.toLowerCase() ? `, spelled ${first.spelling}.` : '.',
          others.length > 0 ? ` Also suggested by ${others.map((o) => o.sender).join(', ')}.` : '')
      : h('p', { text: 'Nobody suggested this name. We found it ourselves.' }),
    meanings.length > 0 && h('div', {},
      h('h2', { text: 'What they said it means' }),
      h('ul', {}, ...meanings.map((m) => h('li', {}, `"${m.meaning!.trim()}" `, h('span', { class: 'muted', text: `from ${m.sender}` })))),
    ),
    options.whyChosen && options.whyChosen.trim() !== '' && h('div', {},
      h('h2', { text: 'Why we chose it' }),
      h('p', { class: 'ks-why', text: options.whyChosen.trim() }),
    ),
    options.edition === 'private' && story.starred.length > 0 && h('div', {},
      h('h2', { text: 'Names we starred along the way' }),
      h('ul', {}, ...story.starred.map((s) => h('li', {},
        h('strong', { text: s.name }),
        `: starred ${dayOf(s.starredOn)}${s.droppedOn ? `, dropped ${dayOf(s.droppedOn)}` : ', still starred at the end'}`,
      ))),
    ),
    story.avoided.length > 0 && h('div', {},
      h('h2', { text: 'Names people asked us not to use' }),
      h('ul', {}, ...story.avoided.map((x) => h('li', {}, h('strong', { text: x.text }), ` from ${x.sender}`))),
    ),
  )
}

export function renderKeepsake(entries: SavedEntry[], parents: ParentLabels, options: KeepsakeOptions = {}): HTMLElement {
  const edition = options.edition ?? 'family'
  const all = oldestFirst(entries)
  const everyone = all.filter((e) => !e.from_parents)
  const ours = all.filter((e) => e.from_parents)
  const avoid = doNotUseList(all)
  const advice = adviceList(all)
  const promises = promisesList(everyone)
  // Each person once, by their latest guesses, like the Guesses tab.
  const t = guessTallies(latestGuesses(all))

  return h('div', { class: `keepsake keepsake-${edition}` },
    options.announcement && storyPage(all, options.announcement, { ...options, edition }),
    h('header', { class: 'ks-head' },
      h('p', { class: 'game-kicker', text: 'Hesraata' }),
      h('h1', { text: 'Names from the people who love you' }),
      h('p', { class: 'muted', text: `${count(everyone.length, 'entry', 'entries')}, sent before you were born.` }),
    ),
    h('section', { class: 'ks-entries' }, ...everyone.map((e) => keepsakeEntry(e, parents, edition))),
    ours.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'What Amma and Appa guessed' }),
        ...ours.map((e) => keepsakeEntry(e, parents, edition)),
        options.real && realLine(options.real, parents) !== '' &&
          h('p', { class: 'ks-real' }, h('span', { class: 'ks-label', text: 'What really happened ' }), realLine(options.real, parents)),
      ),
    // Once the story of the name opens the keepsake, this list is already there.
    !options.announcement && avoid.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'Please do not use' }),
        h('ul', {}, ...avoid.map((a) => h('li', {}, h('strong', { text: a.text }), ` from ${a.sender}`))),
      ),
    advice.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'Advice for your parents' }),
        h('ul', {}, ...advice.map((a) => h('li', {}, `"${a.text}" `, h('span', { class: 'muted', text: `from ${a.sender}` })))),
      ),
    promises.length > 0 &&
      h('section', { class: 'ks-section' },
        h('h2', { text: 'Promises to you' }),
        h('ul', {}, ...promises.map((p) => h('li', {}, `${p.sender} will ${p.text}.`, p.keptOn ? h('strong', { text: ` Kept ${monthYear(p.keptOn)}.` }) : ''))),
      ),
    h('section', { class: 'ks-section' },
      h('h2', { text: 'What everyone guessed' }),
      h('p', { text: `Boy ${t.sex.boy}, Girl ${t.sex.girl}` }),
      h('p', { text: `Looks like ${parents.mom} ${t.looksLike.mom}, ${parents.dad} ${t.looksLike.dad}` }),
      h('p', { text: `Stricter parent: ${parents.mom} ${t.stricter.mom}, ${parents.dad} ${t.stricter.dad}` }),
      h('p', { text: `First word: Amma ${t.firstWord.amma}, Appa ${t.firstWord.appa}` }),
      h('p', { text: `Hair: Lots ${t.hair.lots}, Hardly any ${t.hair.little}` }),
      h('p', { text: `Born: Day ${t.birthTime.day}, Night ${t.birthTime.night}` }),
      h('p', { text: `Spoils the baby more: ${parents.mom} ${t.spoils.mom}, ${parents.dad} ${t.spoils.dad}` }),
      h('p', { text: `Weight: ${WEIGHT_RANGES.map((r) => `${r.text} ${t.weight[r.value]}`).join(', ')}` }),
    ),
  )
}
