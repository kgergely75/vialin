import { formatInt, t } from '../i18n'
import { GAME_MILLIS, type Screen } from '../game/game'
import { NOTE_NAMES, type NoteName, type Pitch, samePitch } from '../model/notation'
import { el, replayAnimation } from './dom'
import { drawGrandStaff } from './staff'

const LEFT_HAND: NoteName[] = ['C', 'D', 'E', 'F']
const RIGHT_HAND: NoteName[] = ['G', 'A', 'H']

type PlayState = Extract<Screen, { kind: 'countdown' | 'playing' }>

/** Playing and countdown share this layout. Returns the element and an update function. */
export function playScreen(onAnswer: (name: NoteName) => void) {
  const time = el('span', 'time')
  const award = el('span', 'award')
  const score = el('span', 'score')
  const keys = new Map<NoteName, HTMLButtonElement>()
  const column = (names: NoteName[]) =>
    el(
      'div',
      'keys',
      ...names.map((name) => {
        const key = el('button', 'key', name)
        key.type = 'button'
        // pointerdown answers on first touch, without waiting for the finger to lift.
        key.onpointerdown = (e) => {
          e.preventDefault()
          onAnswer(name)
        }
        keys.set(name, key)
        return key
      }),
    )

  const canvas = el('canvas', 'staff-canvas')
  const countdown = el('div', 'countdown')
  const panel = el('div', 'staff-panel', canvas, countdown)

  const root = el(
    'main',
    'play',
    el('header', 'topbar', time, award, score),
    el('div', 'board', column(LEFT_HAND), panel, column(RIGHT_HAND)),
  )

  let drawn: Pitch | null | undefined
  let lastSeq = 0
  const redraw = (pitch: Pitch | null) => {
    drawGrandStaff(canvas, pitch)
    drawn = pitch
  }
  new ResizeObserver(() => redraw(drawn ?? null)).observe(panel)

  function update(state: PlayState): void {
    const playing = state.kind === 'playing' ? state : null
    countdown.textContent = state.kind === 'countdown' ? String(state.secondsLeft) : ''
    time.textContent = t.timeLeft(Math.ceil((playing?.timeLeftMillis ?? GAME_MILLIS) / 1000))
    score.textContent = t.score(formatInt(playing?.score ?? 0))

    const pitch = playing?.prompt ?? null
    if (drawn === undefined || (pitch === null) !== (drawn === null) || (pitch && drawn && !samePitch(pitch, drawn))) {
      redraw(pitch)
    }

    const feedback = playing?.feedback ?? null
    for (const name of NOTE_NAMES) {
      const key = keys.get(name)!
      key.classList.toggle(
        'right',
        feedback !== null && (feedback.kind === 'correct' ? feedback.answer === name : feedback.correct === name),
      )
      key.classList.toggle('wrong', feedback?.kind === 'wrong' && feedback.answer === name)
    }

    const last = playing?.lastAward
    if (last && last.seq !== lastSeq) {
      lastSeq = last.seq
      award.textContent = last.points >= 0 ? `+${last.points}` : `−${-last.points}`
      award.classList.toggle('negative', last.points < 0)
      replayAnimation(award, 'show')
    }
  }

  return { root, update }
}
