import { t } from '../i18n'
import { api, type PlayerInfo } from '../net/api'
import { el } from './dom'
import { busy, button, input, onEnter, statusLine } from './page'

/** First launch: pick a nickname, or continue an existing Player with a transfer code. */
export function nicknameScreen(onDone: (player: PlayerInfo) => void, onLater: () => void): HTMLElement {
  const name = input(t.nicknamePlaceholder, 16)
  const status = statusLine()
  const go = button(t.continue, 'primary', () =>
    busy(go, async () => {
      try {
        onDone(await api.setNickname(name.value))
      } catch (e) {
        status.error(e)
      }
    }),
  )
  onEnter(name, () => go.click())

  const code = input(t.transferCodePlaceholder, 14)
  const use = button(t.useCode, 'outline-button', () =>
    busy(use, async () => {
      try {
        onDone(await api.useTransferCode(code.value))
      } catch (e) {
        status.error(e)
      }
    }),
  )
  onEnter(code, () => use.click())

  return el(
    'main',
    'nickname',
    el(
      'div',
      'nickname-panel',
      el('h2', '', t.nicknameTitle),
      el('p', 'help', t.nicknameHelp),
      el('div', 'row', name, go),
      status.element,
      el('p', 'help', t.haveTransferCode),
      el('div', 'row', code, use),
      button(t.later, 'text-button', onLater),
    ),
  )
}
