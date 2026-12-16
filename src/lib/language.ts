// The Kannada or English switch. It covers only the lines written in both
// languages (the baby's lines and the parents' quotes); form labels stay
// English. Kannada shows first; a line with no Kannada yet shows its English.
// The choice lasts for the visit and is not remembered after a reload.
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
    if (button) labelSwitch(button)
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

function labelSwitch(button: HTMLButtonElement): void {
  // The button names the language you switch to.
  button.textContent = lang === 'kn' ? 'English' : 'ಕನ್ನಡ'
  button.lang = lang === 'kn' ? 'en' : 'kn'
  button.setAttribute('aria-label', lang === 'kn' ? 'Show in English' : 'Show in Kannada')
}

// The small button in the top band.
export function langSwitch(): HTMLElement {
  const button = h('button', { type: 'button', class: 'lang-switch' })
  labelSwitch(button)
  button.addEventListener('click', () => setLang(lang === 'kn' ? 'en' : 'kn'))
  switches.add(new WeakRef(button))
  return button
}
