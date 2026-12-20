import './style.css'
import { registerSW } from 'virtual:pwa-register'
import { TonePlayer } from './audio/tonePlayer'
import { Game, type Screen } from './game/game'
import { t } from './i18n'
import { type ClefMode, NOTE_NAMES, type NoteName } from './model/notation'
import { bestScores, soundSetting } from './storage'
import { el } from './ui/dom'
import { homeScreen } from './ui/home'
import { playScreen } from './ui/play'
import { resultsScreen } from './ui/results'

registerSW({ immediate: true })

const tone = new TonePlayer()
let clefMode: ClefMode = 'BOTH'
let soundOn = soundSetting.isOn()
let best = bestScores.all()

const game = new Game({
  onAnswer(prompt, correct) {
    if (soundOn) tone.play(prompt)
    if (!correct) navigator.vibrate?.(60)
  },
  onFinished(result) {
    const newBest = result.score > best[result.clefMode]
    if (newBest) {
      bestScores.save(result.clefMode, result.score)
      best = bestScores.all()
      if (soundOn) tone.playFanfare()
    }
    return newBest
  },
})

function start(): void {
  tone.unlock()
  game.start(clefMode)
}

const app = document.querySelector<HTMLDivElement>('#app')!
document.body.append(el('div', 'rotate-overlay', el('div', 'rotate-icon', '📱'), el('p', '', t.rotate)))

let shown: Screen['kind'] | null = null
let play: ReturnType<typeof playScreen> | null = null
let results: ReturnType<typeof resultsScreen> | null = null

function renderHome(): void {
  app.replaceChildren(
    homeScreen({
      clefMode,
      best,
      soundOn,
      onClefMode(mode) {
        clefMode = mode
        renderHome()
      },
      onSoundOn(on) {
        soundOn = on
        soundSetting.set(on)
      },
      onStart: start,
    }),
  )
}

game.subscribe((screen) => {
  const isNew = screen.kind !== shown && !(screen.kind === 'playing' && shown === 'countdown')
  shown = screen.kind
  switch (screen.kind) {
    case 'home':
      play = results = null
      renderHome()
      break
    case 'countdown':
    case 'playing':
      if (isNew || !play) {
        play = playScreen((name) => game.answer(name))
        app.replaceChildren(play.root)
      }
      play.update(screen)
      break
    case 'results':
      play = null
      results = resultsScreen({
        result: screen.result,
        newBest: screen.newBest,
        onPlayAgain: start,
        onHome: () => game.goHome(),
      })
      app.replaceChildren(results.root)
      break
  }
  void updateWakeLock(screen.kind === 'countdown' || screen.kind === 'playing')
})

// Keyboard: C–H answer, Space/Enter starts or plays again, Esc goes home.
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  const screen = game.current
  const key = e.key.toUpperCase()
  if (screen.kind === 'playing' && (NOTE_NAMES as readonly string[]).includes(key)) {
    game.answer(key as NoteName)
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (screen.kind === 'home') start()
    else if (screen.kind === 'results' && results?.unlocked()) start()
    else return
  } else if (e.key === 'Escape') {
    if (screen.kind !== 'home') game.goHome()
    else return
  } else {
    return
  }
  e.preventDefault()
})

// Leaving the app abandons a running Game, so the clock can't be paused to think.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    game.abandonIfRunning()
    tone.stop()
  }
})

// Keep the screen awake during a Game.
let wakeLock: WakeLockSentinel | null = null
async function updateWakeLock(wanted: boolean): Promise<void> {
  try {
    if (wanted && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen')
      wakeLock.addEventListener('release', () => (wakeLock = null))
    } else if (!wanted && wakeLock) {
      await wakeLock.release()
      wakeLock = null
    }
  } catch {
    // Not supported or not allowed (e.g. battery saver); the Game works without it.
  }
}
