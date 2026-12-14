// One entry card on the private page. Built only with the safe h() helper.
import { h } from '../dom'
import { longCalendarDate } from '../lib/dates'
import type { ParentLabels } from '../settings'
import type { SavedEntry, SavedName } from './group'

export type EntryActions = {
  onStar: (name: SavedName, starred: boolean) => void
  onNotes: (entry: SavedEntry, notes: string) => void
}

function sentAt(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function nameRow(name: SavedName, actions: EntryActions): HTMLElement {
  const star = h('button', {
    class: 'star',
    type: 'button',
    'aria-pressed': String(name.starred),
    'aria-label': `Star ${name.name}`,
    text: name.starred ? '★' : '☆',
  })
  star.addEventListener('click', () => {
    const next = star.getAttribute('aria-pressed') !== 'true'
    star.setAttribute('aria-pressed', String(next))
    star.textContent = next ? '★' : '☆'
    actions.onStar(name, next)
  })
  return h('li', { class: `name name-${name.gender}` },
    h('span', { class: 'name-tag', text: name.gender === 'boy' ? 'Boy' : 'Girl' }),
    h('span', { class: 'name-text', text: name.name }),
    star,
  )
}

function detail(label: string, value: string | null | undefined): HTMLElement | null {
  if (!value) return null
  return h('div', { class: 'detail' }, h('dt', { text: label }), h('dd', { text: value }))
}

export function renderEntry(entry: SavedEntry, parents: ParentLabels, actions: EntryActions): HTMLElement {
  const notes = h('textarea', {
    class: 'notes',
    rows: 2,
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
    entry.guess_weight_kg !== null && `${Number(entry.guess_weight_kg).toFixed(1)} kg`,
    entry.guess_looks_like && `looks like ${parents[entry.guess_looks_like]}`,
    entry.guess_stricter && `${parents[entry.guess_stricter]} is stricter`,
    entry.guess_first_word && `first word ${entry.guess_first_word === 'amma' ? 'Amma' : 'Appa'}`,
    entry.guess_hair && (entry.guess_hair === 'lots' ? 'lots of hair' : 'hardly any hair'),
    entry.guess_birth_time && (entry.guess_birth_time === 'day' ? 'born in the day' : 'born at night'),
    entry.guess_spoils && `${parents[entry.guess_spoils]} spoils the baby more`,
  ].filter(Boolean).join(' · ')

  return h('article', { class: 'entry' },
    h('header', { class: 'entry-head' },
      h('h3', { text: entry.sender_name }),
      h('time', { datetime: entry.created_at, text: sentAt(entry.created_at) }),
    ),
    entry.names.length
      ? h('ul', { class: 'names' }, ...entry.names.map((n) => nameRow(n, actions)))
      : h('p', { class: 'muted', text: 'No names, just guesses.' }),
    h('dl', { class: 'details' },
      detail('Meaning', entry.meaning),
      detail('Do not use', entry.do_not_use),
      detail('Guesses', guesses),
      detail('Advice', entry.advice),
    ),
    notes,
  )
}
