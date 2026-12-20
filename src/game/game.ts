import { type ClefMode, type NoteName, noteName, type Pitch } from '../model/notation'
import { PitchPicker } from '../model/pitchPicker'
import { addPoints, points, WRONG_ANSWER_PENALTY } from '../model/scoring'

export const GAME_MILLIS = 60_000
const COUNTDOWN_FROM = 3
const CORRECT_PAUSE_MILLIS = 150
const WRONG_PAUSE_MILLIS = 700
const TICK_MILLIS = 50

export type Feedback =
  | { kind: 'correct'; answer: NoteName }
  | { kind: 'wrong'; answer: NoteName; correct: NoteName }

/** Points just earned (negative for a wrong answer); `seq` lets the UI restart its fade even when the points repeat. */
export interface Award {
  points: number
  seq: number
}

export interface GameResult {
  clefMode: ClefMode
  score: number
  correct: number
  answered: number
  averageResponseMillis: number | null
  fastestResponseMillis: number | null
}

export type Screen =
  | { kind: 'home' }
  | { kind: 'countdown'; secondsLeft: number }
  | {
      kind: 'playing'
      prompt: Pitch
      timeLeftMillis: number
      score: number
      feedback: Feedback | null
      lastAward: Award | null
    }
  | { kind: 'results'; result: GameResult; newBest: boolean }

/** What the Game needs from the outside world. */
export interface GameEffects {
  onAnswer(prompt: Pitch, correct: boolean): void
  /** Called once per finished Game; returns whether it set a new Best score. */
  onFinished(result: GameResult): boolean
}

export class Game {
  private screen: Screen = { kind: 'home' }
  private readonly listeners = new Set<(s: Screen) => void>()
  private timers: number[] = []

  private picker!: PitchPicker
  private prompt!: Pitch
  private clefMode: ClefMode = 'BOTH'
  private promptShownAt = 0
  private endsAt = 0
  private score = 0
  private correct = 0
  private answered = 0
  private correctResponseMillis = 0
  private fastestResponseMillis: number | null = null
  private feedback: Feedback | null = null
  private lastAward: Award | null = null

  constructor(
    private readonly effects: GameEffects,
    private readonly now: () => number = () => performance.now(),
  ) {}

  get current(): Screen {
    return this.screen
  }

  subscribe(listener: (s: Screen) => void): () => void {
    this.listeners.add(listener)
    listener(this.screen)
    return () => this.listeners.delete(listener)
  }

  start(clefMode: ClefMode): void {
    this.cancel()
    this.clefMode = clefMode
    for (let i = 0; i < COUNTDOWN_FROM; i++) {
      this.later(i * 1000, () => this.show({ kind: 'countdown', secondsLeft: COUNTDOWN_FROM - i }))
    }
    this.later(COUNTDOWN_FROM * 1000, () => this.play())
  }

  answer(name: NoteName): void {
    if (this.screen.kind !== 'playing' || this.feedback !== null) return
    const now = this.now()
    if (now >= this.endsAt) return
    this.answered++
    const responseMillis = now - this.promptShownAt
    const seq = (this.lastAward?.seq ?? 0) + 1
    const right = name === noteName(this.prompt)
    if (right) {
      const pts = points(responseMillis)
      this.score = addPoints(this.score, pts)
      this.correct++
      this.correctResponseMillis += responseMillis
      this.fastestResponseMillis = Math.min(this.fastestResponseMillis ?? Infinity, responseMillis)
      this.lastAward = { points: pts, seq }
      this.feedback = { kind: 'correct', answer: name }
    } else {
      this.score = addPoints(this.score, -WRONG_ANSWER_PENALTY)
      this.lastAward = { points: -WRONG_ANSWER_PENALTY, seq }
      this.feedback = { kind: 'wrong', answer: name, correct: noteName(this.prompt) }
    }
    this.effects.onAnswer(this.prompt, right)
    this.publish()
    this.later(right ? CORRECT_PAUSE_MILLIS : WRONG_PAUSE_MILLIS, () => this.nextPrompt())
  }

  goHome(): void {
    this.cancel()
    this.show({ kind: 'home' })
  }

  /** The app left the foreground: a running Game is abandoned without saving. */
  abandonIfRunning(): void {
    if (this.screen.kind === 'countdown' || this.screen.kind === 'playing') this.goHome()
  }

  private play(): void {
    this.picker = new PitchPicker(this.clefMode)
    this.score = 0
    this.correct = 0
    this.answered = 0
    this.correctResponseMillis = 0
    this.fastestResponseMillis = null
    this.lastAward = null
    this.endsAt = this.now() + GAME_MILLIS
    this.prompt = this.picker.next(null)
    this.showPrompt()
    const tick = window.setInterval(() => {
      if (this.now() >= this.endsAt) this.finish()
      else this.publish()
    }, TICK_MILLIS)
    this.timers.push(tick)
  }

  private nextPrompt(): void {
    if (this.screen.kind !== 'playing') return
    this.prompt = this.picker.next(this.prompt)
    this.showPrompt()
  }

  private showPrompt(): void {
    this.feedback = null
    this.promptShownAt = this.now()
    this.publish()
  }

  private publish(): void {
    this.show({
      kind: 'playing',
      prompt: this.prompt,
      timeLeftMillis: Math.max(0, this.endsAt - this.now()),
      score: this.score,
      feedback: this.feedback,
      lastAward: this.lastAward,
    })
  }

  private finish(): void {
    this.cancel()
    const result: GameResult = {
      clefMode: this.clefMode,
      score: this.score,
      correct: this.correct,
      answered: this.answered,
      averageResponseMillis: this.correct > 0 ? this.correctResponseMillis / this.correct : null,
      fastestResponseMillis: this.fastestResponseMillis,
    }
    const newBest = this.effects.onFinished(result)
    this.show({ kind: 'results', result, newBest })
  }

  private later(millis: number, action: () => void): void {
    this.timers.push(window.setTimeout(action, millis))
  }

  private cancel(): void {
    // setTimeout and setInterval handles share one id space, so clearInterval clears both.
    this.timers.forEach((id) => window.clearInterval(id))
    this.timers = []
    this.feedback = null
  }

  private show(screen: Screen): void {
    this.screen = screen
    this.listeners.forEach((l) => l(screen))
  }
}
