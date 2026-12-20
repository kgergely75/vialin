import { formatInt, t } from '../i18n'
import { CLEF_MODES, type ClefMode } from '../model/notation'
import { el } from './dom'

export interface HomeProps {
  clefMode: ClefMode
  best: Record<ClefMode, number>
  soundOn: boolean
  /** The Player's nickname, or null before one is chosen. */
  nickname: string | null
  onClefMode(mode: ClefMode): void
  onSoundOn(on: boolean): void
  onStart(): void
  onLeaderboard(): void
  /** Tapping the nickname corner: Settings, or the nickname screen when there is none yet. */
  onPlayer(): void
}

export function homeScreen(props: HomeProps): HTMLElement {
  const icon = el('img', 'home-icon')
  icon.src = `${import.meta.env.BASE_URL}icons/icon-512.png`
  icon.alt = ''

  const modes = el('div', 'segmented')
  for (const mode of CLEF_MODES) {
    const button = el('button', mode === props.clefMode ? 'selected' : '', t.clef[mode])
    button.type = 'button'
    button.setAttribute('aria-pressed', String(mode === props.clefMode))
    button.onclick = () => props.onClefMode(mode)
    modes.append(button)
  }

  const toggle = el('input')
  toggle.type = 'checkbox'
  toggle.className = 'switch'
  toggle.checked = props.soundOn
  toggle.onchange = () => props.onSoundOn(toggle.checked)
  const sound = el('label', 'sound-row', t.sound, toggle)

  const start = el('button', 'primary start', t.start)
  start.type = 'button'
  start.onclick = props.onStart

  const leaderboard = el('button', 'outline-button leaderboard-button', `🏆 ${t.leaderboard}`)
  leaderboard.type = 'button'
  leaderboard.onclick = props.onLeaderboard

  const player = el('button', 'player-chip', props.nickname ? `👤 ${props.nickname}` : t.setNickname)
  player.type = 'button'
  player.onclick = props.onPlayer
  if (!navigator.onLine) player.append(el('span', 'offline-chip', t.offlineChip))

  return el(
    'main',
    'home',
    player,
    icon,
    el(
      'div',
      'home-panel',
      el('h1', 'title', 'Vialin'),
      modes,
      el('p', 'best', t.bestScore(formatInt(props.best[props.clefMode]))),
      sound,
      el('div', 'start-row', start, leaderboard),
      el('p', 'keyboard-hint', t.keyboardHint),
    ),
  )
}
