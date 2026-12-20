import { t } from '../i18n'
import { api, type PlayerInfo } from '../net/api'
import { el } from './dom'
import { busy, button, input, onEnter, page, section, statusLine } from './page'

export interface SettingsProps {
  player: PlayerInfo
  onPlayerChanged(player: PlayerInfo | null): void
  onGroups(): void
  onBack(): void
}

export function settingsScreen(props: SettingsProps): HTMLElement {
  const nickStatus = statusLine()
  const nick = input(t.nicknamePlaceholder, 16, props.player.nickname)
  const saveNick = button(t.save, 'primary small', () =>
    busy(saveNick, async () => {
      try {
        props.onPlayerChanged(await api.setNickname(nick.value))
        nickStatus.ok(t.saved)
      } catch (e) {
        nickStatus.error(e)
      }
    }),
  )
  onEnter(nick, () => saveNick.click())

  const codeStatus = statusLine()
  const codeShown = el('p', 'transfer-code')
  const showCode = button(t.showTransferCode, 'outline-button', () =>
    busy(showCode, async () => {
      try {
        codeShown.textContent = await api.newTransferCode()
        codeStatus.clear()
      } catch (e) {
        codeStatus.error(e)
      }
    }),
  )
  const code = input(t.transferCodePlaceholder, 14)
  const useCode = button(t.useCode, 'outline-button', () =>
    busy(useCode, async () => {
      try {
        props.onPlayerChanged(await api.useTransferCode(code.value))
      } catch (e) {
        codeStatus.error(e)
      }
    }),
  )
  onEnter(code, () => useCode.click())

  const deleteStatus = statusLine()
  const del = button(t.deletePlayer, 'danger-button', () => {
    if (!confirm(t.deleteConfirm)) return
    void busy(del, async () => {
      try {
        await api.deleteMyPlayer()
        props.onPlayerChanged(null)
      } catch (e) {
        deleteStatus.error(e)
      }
    })
  })

  return page(
    t.settings,
    props.onBack,
    el(
      'div',
      'two-columns',
      el(
        'div',
        'column',
        section(t.nickname, el('div', 'row', nick, saveNick), nickStatus.element),
        section(
          t.transferCode,
          el('p', 'help', t.transferHelp),
          el('div', 'row', showCode, codeShown),
          el('p', 'help', t.useTransferHelp),
          el('div', 'row', code, useCode),
          codeStatus.element,
        ),
      ),
      el(
        'div',
        'column',
        section(t.groups, button(t.groups + ' ›', 'outline-button', props.onGroups)),
        section(t.deletePlayer, del, deleteStatus.element),
      ),
    ),
  )
}
