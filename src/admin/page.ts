// The private page: log in, read every entry, star names, write notes.
import { h, clear } from '../dom'
import { parentLabels } from '../settings'
import { supabase } from '../supabase'
import { loginEmail } from '../lib/loginEmail'
import { groupBySender, type SavedEntry } from './group'
import { renderSender, type EntryActions } from './render'
import { download, renderGuesses, renderNotes } from './summary'
import { renderAnnounce, type AnnouncementRow } from './announce'
import { forgetOldBabyResult, loadOldBabyResult, renderClosest, type ResultStore } from './closestView'
import type { BabyResult } from './closest'
import type { StarEvent } from './nameStory'
import { count, repeatCounts, shortlist } from './views'

type Tab = 'people' | 'guesses' | 'notes' | 'baby'

// Baby is here: everything for after the birth, kept off Guesses until then.
const TABS: { id: Tab; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'guesses', label: 'Guesses' },
  { id: 'notes', label: 'Notes' },
  { id: 'baby', label: 'Baby is here' },
]

export async function renderAdminPage(app: HTMLElement): Promise<void> {
  document.title = 'Our name ideas'
  const { data } = await supabase.auth.getSession()
  if (data.session) await showEntries(app)
  else showLogin(app)
}

function showLogin(app: HTMLElement): void {
  const email = h('input', { type: 'text', id: 'email', required: true, autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' })
  const password = h('input', { type: 'password', id: 'password', required: true, autocomplete: 'current-password' })
  const status = h('p', { class: 'form-status', role: 'status' })
  const form = h('form', { class: 'card form' },
    h('div', { class: 'field' }, h('label', { for: 'email', text: 'Name' }), email),
    h('div', { class: 'field' }, h('label', { for: 'password', text: 'Password' }), password),
    h('button', { type: 'submit', class: 'send', text: 'Log in' }),
    status,
  )
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    status.textContent = ''
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(email.value), password: password.value })
    if (error) status.textContent = 'That did not work. Check the name and password.'
    else await showEntries(app)
  })
  clear(app)
  app.append(h('div', { class: 'page' }, h('h1', { text: 'Our name ideas' }), form))
}

async function showEntries(app: HTMLElement): Promise<void> {
  clear(app)
  const page = h('div', { class: 'page admin' })
  app.append(page)

  const { data: allowed } = await supabase.rpc('is_admin')
  if (allowed !== true) {
    page.append(
      h('h1', { text: 'Our name ideas' }),
      h('p', { class: 'card', text: 'This account cannot see the entries.' }),
      signOutButton(app),
    )
    return
  }

  const [loaded, stars, announced, story, savedResult] = await Promise.all([
    supabase.from('submissions').select('*, names(*)').order('created_at', { ascending: false }),
    supabase.from('star_history').select('name_id, starred, changed_at').order('changed_at'),
    supabase.from('announcement').select('*').maybeSingle(),
    supabase.from('name_story').select('why_chosen').maybeSingle(),
    supabase.from('baby_result').select('result').maybeSingle(),
  ])
  if (loaded.error) {
    page.append(h('p', { class: 'card', text: 'Could not load the entries. Pull down to try again.' }))
    return
  }
  const entries = (loaded.data ?? []) as SavedEntry[]
  const starHistory = (stars.data ?? []) as StarEvent[]
  let announcement = (announced.data ?? null) as AnnouncementRow | null
  let whyChosen = (story.data?.why_chosen as string | undefined) ?? ''

  // The real answers from "The baby is here!". Answers typed in before they
  // were saved in the database are moved there once, from this phone.
  const saveResult = async (result: BabyResult) => {
    const { error } = await supabase.from('baby_result').upsert({ id: true, result, updated_at: new Date().toISOString() })
    flash(toast, error ? 'Could not save the answers. Try again.' : 'Answers saved')
    return !error
  }
  const results: ResultStore = {
    current: (savedResult.data?.result as BabyResult | undefined) ?? null,
    save: (result) => {
      results.current = result
      void saveResult(result)
    },
  }

  let tab: Tab = 'people'
  const list = h('div', { class: 'entry-list' })
  const toast = h('p', { class: 'toast', role: 'status' })
  const oldResult = loadOldBabyResult()
  if (!results.current && oldResult && !savedResult.error) {
    results.current = oldResult
    if (await saveResult(oldResult)) forgetOldBabyResult()
  }
  const shortlistBox = h('div', { class: 'shortlist' })

  // The starred names, in one row at the top of People.
  const drawShortlist = () => {
    clear(shortlistBox)
    const names = shortlist(entries)
    shortlistBox.append(
      h('h2', { text: 'Our shortlist' }),
      names.length
        ? h('ul', { class: 'chips' }, ...names.map((n) => h('li', { class: `chip chip-${n.gender}`, text: n.name })))
        : h('p', { class: 'muted', text: 'Tap the star on any name below to add it here.' }),
    )
  }

  const actions: EntryActions = {
    onStar: async (name, starred) => {
      name.starred = starred
      drawShortlist()
      const { error } = await supabase.from('names').update({ starred }).eq('id', name.id)
      if (error) flash(toast, 'Could not save that star. Try again.')
    },
    repeats: repeatCounts(entries),
    onNotes: async (entry, notes) => {
      entry.notes = notes
      const { error } = await supabase.from('submissions').update({ notes }).eq('id', entry.id)
      flash(toast, error ? 'Could not save the note. Try again.' : 'Note saved')
    },
    onOurs: async (entry, ours) => {
      entry.from_parents = ours
      actions.repeats = repeatCounts(entries)
      const { error } = await supabase.from('submissions').update({ from_parents: ours }).eq('id', entry.id)
      flash(toast, error ? 'Could not save that. Try again.' : ours ? 'Marked as ours, left out of the scores' : 'Counted again')
    },
  }

  const announceActions = {
    onPublish: async (row: AnnouncementRow) => {
      const { error } = await supabase.from('announcement').upsert({ id: true, ...row, updated_at: new Date().toISOString() })
      if (!error) announcement = row
      return !error
    },
    onTakeDown: async () => {
      const { error } = await supabase.from('announcement').delete().eq('id', true)
      if (!error) announcement = null
      return !error
    },
    onWhyChosen: async (text: string) => {
      whyChosen = text
      const { error } = await supabase.from('name_story').upsert({ id: true, why_chosen: text })
      flash(toast, error ? 'Could not save that. Try again.' : 'Saved')
    },
  }

  const draw = () => {
    clear(list)
    shortlistBox.hidden = tab !== 'people' || entries.length === 0
    list.classList.toggle('entry-grid', tab === 'people')
    tabButtons.forEach((b, i) => b.setAttribute('aria-current', String(TABS[i].id === tab)))
    if (tab === 'guesses') return void list.append(renderGuesses(entries, parentLabels))
    if (tab === 'baby') {
      return void list.append(
        renderClosest(entries, parentLabels, results),
        renderAnnounce(entries, parentLabels, announcement, whyChosen, announceActions, () => results.current),
      )
    }
    if (tab === 'notes') {
      return void list.append(renderNotes(entries, parentLabels, {
        onDownload: () => downloadAll({ entries, star_history: starHistory, announcement, name_story: { why_chosen: whyChosen }, baby_result: results.current }),
        onKept: async (entry, date) => {
          entry.promise_kept_on = date
          const { error } = await supabase.from('submissions').update({ promise_kept_on: date }).eq('id', entry.id)
          flash(toast, error ? 'Could not save the date. Try again.' : 'Date saved')
        },
        keepsake: { announcement, whyChosen, starHistory, real: results.current },
      }))
    }
    if (entries.length === 0) return void list.append(h('p', { class: 'muted', text: 'No entries yet.' }))
    drawShortlist()
    for (const group of groupBySender(entries)) list.append(renderSender(group, parentLabels, actions))
  }

  const tabButtons = TABS.map((t) => {
    const b = h('button', { type: 'button', class: 'tab', text: t.label })
    b.addEventListener('click', () => {
      tab = t.id
      draw()
      window.scrollTo({ top: 0 })
    })
    return b
  })

  const senders = groupBySender(entries).length
  page.append(
    // On a phone the tabs sit at the bottom; on a laptop, in this header.
    h('header', { class: 'admin-head no-print' },
      h('div', { class: 'admin-title' },
        h('h1', { text: 'Our name ideas' }),
        h('p', { class: 'muted', text: `${count(senders, 'person', 'people')}, ${count(entries.length, 'entry', 'entries')}` }),
      ),
      h('nav', { class: 'tabbar', 'aria-label': 'Views' }, ...tabButtons),
      h('div', { class: 'admin-tools' }, signOutButton(app)),
    ),
    shortlistBox,
    list,
    toast,
  )
  draw()
}

function signOutButton(app: HTMLElement): HTMLElement {
  const b = h('button', { type: 'button', class: 'link-button', text: 'Log out' })
  b.addEventListener('click', async () => {
    await supabase.auth.signOut()
    showLogin(app)
  })
  return b
}

function flash(toast: HTMLElement, message: string): void {
  toast.textContent = message
  toast.classList.add('show')
  setTimeout(() => toast.classList.remove('show'), 1800)
}

// A full backup, since the free Supabase plan keeps none: every entry, the
// star history, the announcement and why we chose the name.
function downloadAll(backup: Record<string, unknown>): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  download(blob, `hesraata-${new Date().toISOString().slice(0, 10)}.json`)
}
