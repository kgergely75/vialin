import { errorText, formatInt, t } from '../i18n'
import { CLEF_MODES, type ClefMode } from '../model/notation'
import { api, type Board, type BoardRow, type Period } from '../net/api'
import { el } from './dom'
import { page } from './page'

const MEDALS = ['🥇', '🥈', '🥉']

/** Leaderboards by Clef mode, period (this week / all time) and scope (everyone / one Group). */
export function leaderboardScreen(initialMode: ClefMode, onBack: () => void): HTMLElement {
  let mode = initialMode
  let period: Period = 'week'
  let group: string | null = null

  const list = el('div', 'board-list')
  const modeChips = chips(
    CLEF_MODES.map((m) => [m, t.clef[m]]),
    mode,
    (m) => {
      mode = m as ClefMode
      void load()
    },
  )
  const periodChips = chips(
    [
      ['week', t.thisWeek],
      ['all', t.allTime],
    ],
    period,
    (p) => {
      period = p as Period
      void load()
    },
  )
  const scope = el('select', 'scope-select')
  scope.append(new Option(t.everyone, ''))
  scope.onchange = () => {
    group = scope.value || null
    void load()
  }
  api.myGroups().then(
    (groups) => groups.forEach((g) => scope.append(new Option(g.name, g.id))),
    () => {},
  )

  let request = 0
  async function load(): Promise<void> {
    const mine = ++request
    list.replaceChildren(el('p', 'muted', t.loading))
    try {
      const board = await api.leaderboard(mode, period, group)
      if (mine === request) render(board)
    } catch (e) {
      if (mine === request) list.replaceChildren(el('p', 'muted', errorText(e)))
    }
  }

  function render(board: Board): void {
    if (board.rows.length === 0) {
      list.replaceChildren(el('p', 'muted', t.noScoresYet))
      return
    }
    const rows = board.rows.map(row)
    // Below the top 20, the Player's own row follows a gap.
    if (board.me && !board.rows.some((r) => r.me)) rows.push(el('div', 'board-gap', '…'), row(board.me))
    list.replaceChildren(...rows, el('p', 'muted board-count', t.players(board.players)))
  }

  void load()
  return page(
    t.leaderboard,
    onBack,
    el('div', 'board-layout', el('div', 'board-filters', modeChips, periodChips, scope), list),
  )
}

function row(r: BoardRow): HTMLElement {
  return el(
    'div',
    r.me ? 'board-row me' : 'board-row',
    el('span', 'board-place', MEDALS[r.place - 1] ?? `${r.place}.`),
    el('span', 'board-name', r.nickname),
    el('span', 'board-score', formatInt(r.score)),
  )
}

/** A row of mutually exclusive choices. */
function chips(options: [string, string][], selected: string, onSelect: (value: string) => void): HTMLElement {
  const container = el('div', 'chips')
  for (const [value, label] of options) {
    const chip = el('button', value === selected ? 'chip selected' : 'chip', label)
    chip.type = 'button'
    chip.onclick = () => {
      container.querySelectorAll('.chip').forEach((c) => c.classList.remove('selected'))
      chip.classList.add('selected')
      onSelect(value)
    }
    container.append(chip)
  }
  return container
}
