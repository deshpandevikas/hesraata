// A tiny helper for building page elements.
//
// Safety rule for the whole app: text people typed is only ever set with
// textContent (through `text` or string children here), never as HTML. That
// way a "name" containing a script shows as plain letters and never runs.

type Attrs = Record<string, string | number | boolean | undefined>
type Child = Node | string | null | undefined | false

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue
    if (key === 'text') el.textContent = String(value)
    else if (key === 'class') el.className = String(value)
    else el.setAttribute(key, value === true ? '' : String(value))
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue
    el.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return el
}

export function clear(el: Element): void {
  el.replaceChildren()
}
