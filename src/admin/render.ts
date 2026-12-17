// One entry card on the private page. Built only with the safe h() helper.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry, SavedName, SenderGroup } from './group'
import { soundKey } from './views'
import { PROMISES, RELATIONS } from '../lib/babyHost'
import { weightText } from '../lib/weight'

export type EntryActions = {
  onStar: (name: SavedName, starred: boolean) => void
  onNotes: (entry: SavedEntry, notes: string) => void
  // Marks one of our own entries, so it stays out of everyone's scores.
  onOurs?: (entry: SavedEntry, ours: boolean) => void
  // How many people suggested each name, by sound-alike key (2 or more only).
  repeats?: Map<string, number>
}

function sentAt(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// One name as a small chip: tap it to star or unstar. Boy names are green,
// girl names marigold.
function nameChip(name: SavedName, actions: EntryActions): HTMLElement {
  const mark = h('span', { class: 'chip-star', 'aria-hidden': 'true', text: name.starred ? '★' : '☆' })
  const chip = h('button', {
    class: `chip chip-${name.gender}`,
    type: 'button',
    'aria-pressed': String(name.starred),
    'aria-label': `Star ${name.name} (${name.gender})`,
    title: name.gender === 'boy' ? 'Boy name' : 'Girl name',
  }, mark, h('span', { text: name.name }))
  const people = actions.repeats?.get(soundKey(name.name))
  if (people) chip.append(h('span', { class: 'chip-count', title: `Suggested by ${people} people`, text: `×${people}` }))
  chip.addEventListener('click', () => {
    const next = chip.getAttribute('aria-pressed') !== 'true'
    chip.setAttribute('aria-pressed', String(next))
    mark.textContent = next ? '★' : '☆'
    actions.onStar(name, next)
  })
  return h('li', {}, chip)
}

function detail(label: string, value: string | null | undefined): HTMLElement | null {
  if (!value) return null
  return h('div', { class: 'detail' }, h('dt', { text: label }), h('dd', { text: value }))
}

export function renderEntry(entry: SavedEntry, parents: ParentLabels, actions: EntryActions): HTMLElement {
  const notes = h('textarea', {
    class: 'notes',
    rows: 2,
    hidden: entry.notes === '',
    maxlength: 2000,
    placeholder: 'Our notes',
    'aria-label': `Notes on ${entry.sender_name}'s entry`,
  })
  notes.value = entry.notes
  let timer: ReturnType<typeof setTimeout> | undefined
  notes.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(() => actions.onNotes(entry, notes.value), 700)
  })

  const guesses = [
    entry.guess_sex && (entry.guess_sex === 'boy' ? 'Boy' : 'Girl'),
    entry.guess_date && longCalendarDate(entry.guess_date),
    entry.guess_weight && weightText(entry.guess_weight),
    entry.guess_looks_like && `looks like ${parents[entry.guess_looks_like]}`,
    entry.guess_stricter && `${parents[entry.guess_stricter]} is stricter`,
    entry.guess_first_word && `first word ${entry.guess_first_word === 'amma' ? 'Amma' : 'Appa'}`,
    entry.guess_hair && (entry.guess_hair === 'lots' ? 'lots of hair' : 'hardly any hair'),
    entry.guess_birth_time && (entry.guess_birth_time === 'day' ? 'born in the day' : 'born at night'),
    entry.guess_spoils && `${parents[entry.guess_spoils]} spoils the baby more`,
  ].filter(Boolean).join(' · ')

  // Notes stay out of the way until one of you wants to write one.
  const addNote = h('button', { type: 'button', class: 'link-button add-note', text: '+ note', hidden: entry.notes !== '' })
  addNote.addEventListener('click', () => {
    addNote.hidden = true
    notes.hidden = false
    notes.focus()
  })

  // "This is ours": the two of us fill in the form too, then mark our entries.
  const ours = h('label', { class: 'check ours-toggle' })
  const oursBox = h('input', { type: 'checkbox', 'aria-label': `This is ours: ${entry.sender_name}` })
  oursBox.checked = entry.from_parents === true
  oursBox.addEventListener('change', () => actions.onOurs?.(entry, oursBox.checked))
  ours.append(oursBox, h('span', { text: 'This is ours' }))

  return h('article', { class: `entry${entry.from_parents ? ' entry-ours' : ''}` },
    h('header', { class: 'entry-head' },
      h('h3', { text: entry.sender_name }),
      h('time', { datetime: entry.created_at, text: sentAt(entry.created_at) }),
    ),
    entry.names.length
      ? h('ul', { class: 'chips' }, ...entry.names.map((n) => nameChip(n, actions)))
      : h('p', { class: 'muted', text: 'No names, just guesses.' }),
    h('dl', { class: 'details' },
      detail('Baby calls them', RELATIONS.find((r) => r.value === entry.relation)?.en),
      detail('Meaning', entry.meaning),
      detail('Do not use', entry.do_not_use),
      detail('Advice', entry.advice),
      detail('Guesses', guesses),
      detail('Promise', PROMISES.find((p) => p.value === entry.promise)?.text),
    ),
    h('div', { class: 'entry-foot' }, addNote, actions.onOurs && ours),
    notes,
  )
}

// Everything one person sent. A single send is a plain card; someone who sent
// more than once gets one box with their name on top and each send inside it.
export function renderSender(group: SenderGroup, parents: ParentLabels, actions: EntryActions): HTMLElement {
  if (group.entries.length === 1) {
    return h('section', { class: 'sender' }, renderEntry(group.entries[0], parents, actions))
  }
  return h('section', { class: 'sender sender-box' },
    h('header', { class: 'sender-head' },
      h('h3', { text: group.displayName }),
      h('span', { class: 'count-badge', text: `sent ${group.entries.length} times` }),
    ),
    ...group.entries.map((e) => renderEntry(e, parents, actions)),
  )
}
