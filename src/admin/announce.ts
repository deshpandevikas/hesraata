// The birth announcement, written on the private page. Once published, the
// public link shows it to everyone. Every word in it is typed here by the
// parents, so the public page never works anything out from anyone's entry.
// "Why we chose this name" is saved separately and only goes in the keepsake.
import { h } from '../dom'
import type { ParentLabels } from '../settings'
import type { SavedEntry } from './group'
import { rankGuesses, type BabyResult } from './closest'
import { nameStory } from './nameStory'

export type AnnouncementRow = {
  baby_name: string
  birth_date: string
  message: string | null
  suggested_by: string | null
  closest_first: string | null
  closest_second: string | null
  closest_third: string | null
}

export type AnnounceActions = {
  onPublish: (row: AnnouncementRow) => Promise<boolean>
  onTakeDown: () => Promise<boolean>
  onWhyChosen: (text: string) => void
}

// Suggestions to start from, which the parents can change or clear: who
// suggested the name first, and the top three from "The baby is here!".
export function suggestedFill(entries: SavedEntry[], babyName: string, real: BabyResult | null): { suggestedBy: string; closest: string[] } {
  const first = babyName.trim() ? nameStory(entries, babyName, []).suggestions[0] : undefined
  const closest = real ? rankGuesses(entries, real).filter((r) => r.rank <= 3).slice(0, 3).map((r) => r.sender) : []
  return { suggestedBy: first?.sender ?? '', closest }
}

function field(id: string, label: string, input: HTMLInputElement | HTMLTextAreaElement, hint?: string): HTMLElement {
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), input, hint && h('p', { class: 'small hint', text: hint }))
}

export function renderAnnounce(
  entries: SavedEntry[],
  _parents: ParentLabels,
  current: AnnouncementRow | null,
  whyChosen: string,
  actions: AnnounceActions,
  // The real answers saved on "The baby is here!", for "Fill in from the entries".
  real: () => BabyResult | null,
): HTMLElement {
  const name = h('input', { type: 'text', id: 'an-name', maxlength: 40, required: true, autocapitalize: 'words' })
  const date = h('input', { type: 'date', id: 'an-date', required: true })
  const message = h('textarea', { id: 'an-message', rows: 2, maxlength: 300 })
  const suggestedBy = h('input', { type: 'text', id: 'an-suggested', maxlength: 100 })
  const closest = [1, 2, 3].map((i) => h('input', { type: 'text', id: `an-closest-${i}`, maxlength: 60, 'aria-label': `Guessed closest, place ${i}` }))
  name.value = current?.baby_name ?? ''
  date.value = current?.birth_date ?? ''
  message.value = current?.message ?? ''
  suggestedBy.value = current?.suggested_by ?? ''
  ;[current?.closest_first, current?.closest_second, current?.closest_third].forEach((c, i) => (closest[i].value = c ?? ''))

  const fill = h('button', { type: 'button', class: 'link-button', text: 'Fill in from the entries' })
  fill.addEventListener('click', () => {
    const s = suggestedFill(entries, name.value, real())
    suggestedBy.value = s.suggestedBy
    closest.forEach((input, i) => (input.value = s.closest[i] ?? ''))
  })

  const status = h('p', { class: 'form-status', role: 'status' })
  const publish = h('button', { type: 'submit', class: 'send', text: current ? 'Update the announcement' : 'Publish the announcement' })
  const takeDown = h('button', { type: 'button', class: 'pill', text: 'Take it down', hidden: !current })
  const form = h('form', { class: 'announce-form' },
    field('an-name', "Baby's name", name),
    field('an-date', 'Birth date', date),
    field('an-message', 'A line from us', message),
    field('an-suggested', 'Name suggested by', suggestedBy, 'Relation words or first names only.'),
    h('div', { class: 'field' },
      h('p', { class: 'field-label', text: 'Guessed closest' }),
      ...closest,
      h('p', { class: 'small hint', text: 'Leave out anyone who would not want to be named.' }),
    ),
    fill,
    publish,
    takeDown,
    status,
  )
  const clean = (v: string) => (v.trim() === '' ? null : v.trim())
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    if (!window.confirm('Everyone with the link will see this. Publish it?')) return
    const ok = await actions.onPublish({
      baby_name: name.value.trim(),
      birth_date: date.value,
      message: clean(message.value),
      suggested_by: clean(suggestedBy.value),
      closest_first: clean(closest[0].value),
      closest_second: clean(closest[1].value),
      closest_third: clean(closest[2].value),
    })
    status.textContent = ok ? 'Published. The link now shows the announcement.' : 'Could not publish. Try again.'
    if (ok) {
      takeDown.hidden = false
      publish.textContent = 'Update the announcement'
    }
  })
  takeDown.addEventListener('click', async () => {
    if (!window.confirm('Take the announcement off the public page?')) return
    const ok = await actions.onTakeDown()
    status.textContent = ok ? 'Taken down.' : 'Could not take it down. Try again.'
    if (ok) {
      takeDown.hidden = true
      publish.textContent = 'Publish the announcement'
    }
  })

  // Saved a moment after typing stops, like the notes.
  const why = h('textarea', { id: 'why-chosen', rows: 4, maxlength: 3000 })
  why.value = whyChosen
  let timer: ReturnType<typeof setTimeout> | undefined
  why.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(() => actions.onWhyChosen(why.value), 700)
  })

  // Two boxes: the announcement, then the keepsake-only "why", which saves
  // on its own and is not part of publishing.
  return h('div', {},
    h('section', { class: 'entry announce-admin' },
      h('h3', { text: 'Announce the name' }),
      h('p', { class: 'muted', text: 'Publish this and the public link becomes the announcement.' }),
      form,
    ),
    h('section', { class: 'entry' },
      h('h3', { text: 'Why we chose this name' }),
      field('why-chosen', 'In your own words', why, 'Only in the keepsake, never on the public page. Saved as you type.'),
    ),
  )
}
