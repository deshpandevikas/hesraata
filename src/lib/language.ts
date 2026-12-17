// The Kannada or English switch. It covers only the lines written in both
// languages (the baby's lines and the parents' quotes); form labels stay
// English. Kannada shows first; a line with no Kannada yet shows its English.
// The choice lasts for the visit; a half-filled form saved on the phone keeps
// it too, so the form comes back in the language they were reading.
import { h } from '../dom'

export type Lang = 'kn' | 'en'
export type BilingualLine = { en: string; kn?: string }

let lang: Lang = 'kn'

// Every element whose text follows the switch. Held weakly, so a screen that
// is gone can be cleaned up by the browser.
const live = new Set<{ ref: WeakRef<HTMLElement>; update: () => void }>()
const switches = new Set<WeakRef<HTMLButtonElement>>()

export function getLang(): Lang {
  return lang
}

export function say(line: BilingualLine): string {
  return lang === 'kn' && line.kn ? line.kn : line.en
}

function refresh(): void {
  for (const item of live) {
    if (item.ref.deref()) item.update()
    else live.delete(item)
  }
  for (const ref of switches) {
    const button = ref.deref()
    if (button) markSwitch(button)
    else switches.delete(ref)
  }
}

export function setLang(next: Lang): void {
  lang = next
  refresh()
}

// Shows `line()` in the chosen language, now and after every switch. `line`
// is a function so the text can also change for other reasons, like the
// baby's greeting after a relation is picked; call the returned update then.
export function liveText(el: HTMLElement, line: () => BilingualLine | null): () => void {
  const update = () => {
    const l = line()
    el.textContent = l ? say(l) : ''
    el.lang = l && lang === 'kn' && l.kn ? 'kn' : 'en'
    el.hidden = l === null
  }
  update()
  live.add({ ref: new WeakRef(el), update })
  return update
}

// A paragraph or span showing one fixed line.
export function line(tag: 'p' | 'span', attrs: Record<string, string>, text: BilingualLine): HTMLElement {
  const el = h(tag, attrs)
  liveText(el, () => text)
  return el
}

// The switch under the red band: both languages always shown, the one in use
// filled in, so nobody misses that they can change it.
export function langSwitch(): HTMLElement {
  const choices: [Lang, string][] = [['kn', 'ಕನ್ನಡ'], ['en', 'English']]
  const buttons = choices.map(([value, label]) => {
    const button = h('button', { type: 'button', class: 'lang-choice', lang: value, text: label })
    button.dataset.lang = value
    button.addEventListener('click', () => setLang(value))
    switches.add(new WeakRef(button))
    markSwitch(button)
    return button
  })
  return h('div', { class: 'lang-row' }, h('div', { class: 'lang-switch', role: 'group', 'aria-label': 'Language' }, ...buttons))
}

function markSwitch(button: HTMLButtonElement): void {
  button.setAttribute('aria-pressed', String(button.dataset.lang === lang))
}
