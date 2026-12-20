import { errorText, t } from '../i18n'
import { api, type GroupInfo } from '../net/api'
import { el } from './dom'
import { busy, button, input, onEnter, page, section, statusLine } from './page'

/** Create or join Groups, and manage the ones you are in. */
export function groupsScreen(onBack: () => void): HTMLElement {
  const status = statusLine()
  const list = el('div', 'group-list')

  const name = input(t.groupNamePlaceholder, 30)
  const create = button(t.create, 'primary small', () =>
    busy(create, async () => {
      try {
        await api.createGroup(name.value)
        name.value = ''
        status.clear()
        await load()
      } catch (e) {
        status.error(e)
      }
    }),
  )
  onEnter(name, () => create.click())

  const code = input(t.joinCodePlaceholder, 6)
  const join = button(t.join, 'primary small', () =>
    busy(join, async () => {
      try {
        await api.joinGroup(code.value)
        code.value = ''
        status.clear()
        await load()
      } catch (e) {
        status.error(e)
      }
    }),
  )
  onEnter(code, () => join.click())

  async function load(): Promise<void> {
    try {
      const groups = await api.myGroups()
      list.replaceChildren(...(groups.length ? groups.map(card) : [el('p', 'muted', t.noGroups)]))
    } catch (e) {
      list.replaceChildren(el('p', 'muted', errorText(e)))
    }
  }

  /** Runs a Group action, then reloads the list; errors go to the status line. */
  const act = (action: () => Promise<unknown>) => async () => {
    try {
      await action()
      status.clear()
      await load()
    } catch (e) {
      status.error(e)
    }
  }

  function card(g: GroupInfo): HTMLElement {
    const members = el('div', 'member-list')
    let open = false
    const toggle = button(t.showMembers, 'text-button', async () => {
      open = !open
      if (!open) return members.replaceChildren()
      try {
        const list = await api.groupMembers(g.id)
        members.replaceChildren(
          ...list.map((m) => {
            const line = el('div', 'member', el('span', '', m.nickname + (m.isOwner ? ` (${t.owner})` : '')))
            if (g.isOwner && !m.me) {
              line.append(
                button(t.remove, 'text-button danger', () => {
                  if (confirm(t.removeConfirm(m.nickname))) void act(() => api.removeMember(g.id, m.playerId))()
                }),
              )
            }
            return line
          }),
        )
      } catch (e) {
        status.error(e)
      }
    })

    const actions = el(
      'div',
      'group-actions',
      toggle,
      button(t.leave, 'text-button', () => {
        if (confirm(t.leaveConfirm(g.name))) void act(() => api.leaveGroup(g.id))()
      }),
    )
    if (g.isOwner) {
      actions.append(
        button(t.rename, 'text-button', () => {
          const newName = prompt(t.renamePrompt, g.name)
          if (newName !== null) void act(() => api.renameGroup(g.id, newName))()
        }),
        button(t.newCode, 'text-button', () => {
          if (confirm(t.newCodeConfirm)) void act(() => api.newJoinCode(g.id))()
        }),
        button(t.deleteGroup, 'text-button danger', () => {
          if (confirm(t.deleteGroupConfirm(g.name))) void act(() => api.deleteGroup(g.id))()
        }),
      )
    }

    return el(
      'div',
      'group-card',
      el(
        'div',
        'group-head',
        el('strong', '', g.name + (g.isOwner ? ' ★' : '')),
        el('span', 'muted', t.members(g.members)),
        el('span', 'join-code', `${t.code}: ${g.joinCode}`),
      ),
      actions,
      members,
    )
  }

  void load()
  return page(
    t.groups,
    onBack,
    el(
      'div',
      'two-columns',
      el(
        'div',
        'column narrow',
        section(t.createGroup, el('div', 'row', name, create)),
        section(t.joinGroup, el('div', 'row', code, join)),
        status.element,
      ),
      el('div', 'column', section(t.myGroups, list)),
    ),
  )
}
