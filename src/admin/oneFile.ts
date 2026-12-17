// "Save the keepsake as one file": a single web page with every entry, the
// story of the name and its own styles inside it. It links to nothing (not
// this site, not the database, no outside fonts), so it still opens from a
// folder with no internet long after the site is gone.
import { h } from '../dom'

// Plain styles for the saved file, with the phone's own fonts.
const FILE_CSS = `
body { margin: 0; background: #fff; color: #221b18; font: 16px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
h1, h2, h3 { line-height: 1.2; }
h2 { color: #1d4f2e; margin: 1.5rem 0 0.5rem; }
.muted { color: #5a4f49; }
.game-kicker { text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.8rem; font-weight: 700; color: #8a5300; margin: 0; }
.ks-story { border-bottom: 2px solid #e9b422; padding-bottom: 1.5rem; margin-bottom: 2rem; }
.ks-story-name { font-size: 2.6rem; margin: 0.25rem 0; color: #9e1b22; }
.ks-why { white-space: pre-wrap; }
.ks-head { text-align: center; border-bottom: 2px solid #e9b422; padding-bottom: 1rem; margin-bottom: 1rem; }
.ks-entry { padding: 0.75rem 0; border-bottom: 1px dashed #cfc6be; }
.ks-entry h3 { margin: 0 0 0.25rem; overflow-wrap: anywhere; }
.ks-entry p { margin: 0.15rem 0; overflow-wrap: anywhere; }
.ks-label { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #8a5300; }
.ks-meaning { font-style: italic; }
.ks-guesses { color: #5a4f49; font-size: 0.9rem; }
.ks-section { margin-top: 1.5rem; }
`

// The whole file, as text, ready to download.
export function keepsakeFile(keepsake: HTMLElement, title: string): string {
  const doc = document.implementation.createHTMLDocument(title)
  const meta = doc.createElement('meta')
  meta.setAttribute('charset', 'utf-8')
  doc.head.prepend(meta)
  const style = doc.createElement('style')
  style.textContent = FILE_CSS
  doc.head.append(style)
  doc.body.append(h('main', {}, keepsake.cloneNode(true)))
  return `<!doctype html>\n${doc.documentElement.outerHTML}\n`
}
