// The private page: log in, read every entry, star names, write notes.
import { h, clear } from '../dom'
import { parentLabels } from '../settings'
import { supabase } from '../supabase'
import { loginEmail } from '../lib/loginEmail'
import { groupBySender, onlyStarred, type SavedEntry } from './group'
import { renderSender, type EntryActions } from './render'
import { renderGuesses, renderNotes } from './summary'
import { onlyRepeated, repeatCounts } from './views'

type Tab = 'names' | 'guesses' | 'notes'

const TABS: { id: Tab; label: string }[] = [
  { id: 'names', label: 'Names' },
  { id: 'guesses', label: 'Guesses' },
  { id: 'notes', label: 'Notes' },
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

  const { data, error } = await supabase
    .from('submissions')
    .select('*, names(*)')
    .order('created_at', { ascending: false })
  if (error) {
    page.append(h('p', { class: 'card', text: 'Could not load the entries. Pull down to try again.' }))
    return
  }
  const entries = (data ?? []) as SavedEntry[]

  let starredOnly = false
  let repeatsOnly = false
  let tab: Tab = 'names'
  const list = h('div', { class: 'entry-list' })
  const toast = h('p', { class: 'toast', role: 'status' })

  const actions: EntryActions = {
    onStar: async (name, starred) => {
      name.starred = starred
      const { error } = await supabase.from('names').update({ starred }).eq('id', name.id)
      if (error) flash(toast, 'Could not save that star. Try again.')
    },
    repeats: repeatCounts(entries),
    onNotes: async (entry, notes) => {
      entry.notes = notes
      const { error } = await supabase.from('submissions').update({ notes }).eq('id', entry.id)
      flash(toast, error ? 'Could not save the note. Try again.' : 'Note saved')
    },
  }

  const draw = () => {
    clear(list)
    filter.hidden = tab !== 'names'
    repeatsFilter.hidden = tab !== 'names'
    list.classList.toggle('entry-grid', tab === 'names')
    tabButtons.forEach((b, i) => b.setAttribute('aria-current', String(TABS[i].id === tab)))
    if (tab === 'guesses') return void list.append(renderGuesses(entries, parentLabels))
    if (tab === 'notes') return void list.append(renderNotes(entries, parentLabels))
    let shown = starredOnly ? onlyStarred(entries) : entries
    if (repeatsOnly) shown = onlyRepeated(shown)
    if (shown.length === 0) {
      const why = repeatsOnly ? 'No name has come from two different people yet.' : starredOnly ? 'No starred names yet.' : 'No entries yet.'
      list.append(h('p', { class: 'muted', text: why }))
      return
    }
    for (const group of groupBySender(shown)) list.append(renderSender(group, parentLabels, actions))
  }

  const filter = h('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', text: '★ Starred only' })
  filter.addEventListener('click', () => {
    starredOnly = !starredOnly
    filter.setAttribute('aria-pressed', String(starredOnly))
    draw()
  })

  const repeatsFilter = h('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', text: '×2 Suggested twice' })
  repeatsFilter.addEventListener('click', () => {
    repeatsOnly = !repeatsOnly
    repeatsFilter.setAttribute('aria-pressed', String(repeatsOnly))
    draw()
  })

  const download = h('button', { type: 'button', class: 'pill', text: 'Download all' })
  download.addEventListener('click', () => downloadAll(entries))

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
        h('p', { class: 'muted', text: `${entries.length} entries from ${senders} people` }),
      ),
      h('nav', { class: 'tabbar', 'aria-label': 'Views' }, ...tabButtons),
      h('div', { class: 'admin-tools' }, filter, repeatsFilter, download, signOutButton(app)),
    ),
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

// A full backup, since the free Supabase plan keeps none.
function downloadAll(entries: SavedEntry[]): void {
  const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = h('a', { href: url, download: `hesraata-${new Date().toISOString().slice(0, 10)}.json` })
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
