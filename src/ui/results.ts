import { formatInt, formatPercent, formatSeconds, t } from '../i18n'
import type { GameResult } from '../game/game'
import { MAX_STARS, rankOf, starsOf } from '../model/rank'
import type { Submission } from '../net/queue'
import { el } from './dom'

const COUNT_UP_MILLIS = 1_200
const STAR_STEP_MILLIS = 250
/** Taps still landing from the Game must not skip the results. */
export const BUTTONS_LOCKED_MILLIS = 2_500

export interface ResultsProps {
  result: GameResult
  newBest: boolean
  /** Where the Game landed on this week's Leaderboard, once the server answers; null without a Player. */
  submission: Promise<Submission> | null
  onPlayAgain(): void
  onHome(): void
}

/** Returns the screen and whether its buttons have unlocked (for keyboard shortcuts). */
export function resultsScreen(props: ResultsProps): { root: HTMLElement; unlocked: () => boolean } {
  const { result, newBest } = props
  const rank = rankOf(result.score)
  const stars = starsOf(rank)
  const revealAt = COUNT_UP_MILLIS + stars * STAR_STEP_MILLIS + 150

  const starRow = el('div', 'stars')
  for (let i = 0; i < MAX_STARS; i++) {
    const star = el('span', i < stars ? 'star earned' : 'star', '★')
    if (i === 1) star.classList.add('middle')
    star.style.animationDelay = `${COUNT_UP_MILLIS + i * STAR_STEP_MILLIS}ms`
    starRow.append(star)
  }

  const title = fadeIn(el('div', 'rank-title', t.rank[rank]), revealAt)
  const score = el('div', 'final-score', '0')
  countUp(score, result.score)

  const summary = el(
    'div',
    'summary',
    starRow,
    title,
    score,
    el('div', 'played-mode', t.clefModePlayed(t.clef[result.clefMode])),
  )
  if (newBest) summary.append(fadeIn(el('div', 'new-best', `🏆 ${t.newBest}`), revealAt))
  if (props.submission) summary.append(fadeIn(weeklyPlace(props.submission), revealAt))

  const accuracy = result.answered > 0 ? formatPercent(result.correct / result.answered) : '–'
  const cards = el(
    'div',
    'cards',
    statCard('🎯', t.accuracy, accuracy, t.correctOfAnswered(result.correct, result.answered)),
    statCard('⏱', t.averageTime, formatSeconds(result.averageResponseMillis), t.perCorrectAnswer),
    statCard('⚡', t.fastest, formatSeconds(result.fastestResponseMillis), null),
  )

  const home = el('button', 'outline', t.home)
  const again = el('button', 'gold', t.playAgain)
  for (const b of [home, again]) {
    b.type = 'button'
    b.disabled = true
  }
  home.onclick = props.onHome
  again.onclick = props.onPlayAgain
  // Centred, away from where the answer columns were, and hidden until unlocked.
  const buttons = el('div', 'result-buttons', home, again)
  let unlocked = false
  window.setTimeout(() => {
    unlocked = true
    home.disabled = false
    again.disabled = false
    buttons.classList.add('shown')
  }, BUTTONS_LOCKED_MILLIS)

  const root = el('main', 'results', el('div', 'results-body', summary, cards), buttons)
  if (newBest) root.append(confetti())
  return { root, unlocked: () => unlocked }
}

/** E.g. "Heti helyezés: 3. (↑2)"; filled in when the server answers. */
function weeklyPlace(submission: Promise<Submission>): HTMLElement {
  const line = el('div', 'weekly-place')
  void submission.then((s) => {
    if (s.kind === 'offline') {
      line.textContent = t.scoreQueued
      line.classList.add('muted')
    } else if (s.kind === 'placed' && s.place.after !== null) {
      const { before, after } = s.place
      const change =
        before === null ? ` (${t.newOnBoard})` : before > after ? ` (↑${before - after})` : ''
      line.textContent = t.weeklyPlace(t.ordinal(after)) + change
    }
  })
  return line
}

function fadeIn(element: HTMLElement, afterMillis: number): HTMLElement {
  element.classList.add('fade-in')
  element.style.animationDelay = `${afterMillis}ms`
  return element
}

function countUp(element: HTMLElement, target: number): void {
  const start = performance.now()
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / COUNT_UP_MILLIS)
    const eased = 1 - (1 - p) ** 3
    element.textContent = formatInt(Math.round(target * eased))
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function statCard(icon: string, label: string, value: string, detail: string | null): HTMLElement {
  const text = el('div', 'card-text', el('div', 'card-label', label))
  if (detail) text.append(el('div', 'card-detail', detail))
  return el('div', 'card', el('span', 'card-icon', icon), text, el('span', 'card-value', value))
}

const CONFETTI_MILLIS = 3_000
const BURST_X = 0.33
const BURST_Y = 0.5
const GRAVITY = 0.6
const CONFETTI_COLORS = ['#F2C46D', '#CDB4FF', '#FF8FB1', '#FFFFFF', '#FFB347']

/** A one-off burst from the score, falling under gravity and fading out. */
function confetti(): HTMLCanvasElement {
  const canvas = el('canvas', 'confetti')
  const pieces = Array.from({ length: 140 }, () => ({
    x: Math.random() * 0.1 - 0.05,
    vx: Math.random() * 0.6 - 0.3,
    vy: -(0.5 + Math.random() * 0.7),
    spin: Math.random() * 2 - 1,
    size: 6 + Math.random() * 10,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
  }))
  let started = 0
  const frame = (now: number) => {
    if (!canvas.isConnected) return
    started ||= now
    const p = (now - started) / CONFETTI_MILLIS
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    const g = canvas.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (p >= 1) return
    const time = (p * CONFETTI_MILLIS) / 1000
    g.globalAlpha = 1 - p * p * p
    for (const piece of pieces) {
      const x = w * (BURST_X + piece.x + piece.vx * time)
      const y = h * (BURST_Y + piece.vy * time + GRAVITY * time * time)
      g.save()
      g.translate(x, y)
      g.rotate((piece.spin * time * 540 * Math.PI) / 180)
      g.fillStyle = piece.color
      g.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2)
      g.restore()
    }
    requestAnimationFrame(frame)
  }
  window.setTimeout(() => requestAnimationFrame(frame), COUNT_UP_MILLIS)
  return canvas
}
