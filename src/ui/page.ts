import { errorText, t } from '../i18n'
import { el } from './dom'

/** The frame of the non-game screens: a back button, a title and scrollable content. */
export function page(title: string, onBack: () => void, ...content: Node[]): HTMLElement {
  const back = button(t.back, 'text-button', onBack)
  return el('main', 'page', el('header', 'page-header', back, el('h2', '', title)), el('div', 'page-body', ...content))
}

export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', className, label)
  b.type = 'button'
  b.onclick = onClick
  return b
}

export function input(placeholder: string, maxLength: number, value = ''): HTMLInputElement {
  const i = el('input', 'text-input')
  i.placeholder = placeholder
  i.maxLength = maxLength
  i.value = value
  i.autocomplete = 'off'
  i.spellcheck = false
  return i
}

/** A line that shows the outcome of an action: an error in red, or a short confirmation. */
export function statusLine(): { element: HTMLElement; error(e: unknown): void; ok(text: string): void; clear(): void } {
  const element = el('p', 'status-line')
  return {
    element,
    error(e) {
      element.textContent = errorText(e)
      element.className = 'status-line error'
    },
    ok(text) {
      element.textContent = text
      element.className = 'status-line ok'
    },
    clear() {
      element.textContent = ''
    },
  }
}

/** Runs an action with its button disabled, so a double tap can't send it twice. */
export async function busy<T>(b: HTMLButtonElement, action: () => Promise<T>): Promise<T> {
  b.disabled = true
  try {
    return await action()
  } finally {
    b.disabled = false
  }
}

export function section(title: string, ...content: Node[]): HTMLElement {
  return el('section', 'card-section', el('h3', '', title), ...content)
}

/** Submits on Enter from an input, like a form. */
export function onEnter(i: HTMLInputElement, action: () => void): void {
  i.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') action()
  })
}
