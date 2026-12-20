import './style.css'
import { registerSW } from 'virtual:pwa-register'
import { TonePlayer } from './audio/tonePlayer'
import { Game, type Screen } from './game/game'
import { t } from './i18n'
import { CLEF_MODES, type ClefMode, NOTE_NAMES, type NoteName } from './model/notation'
import { api, type PlayerInfo } from './net/api'
import { enqueue, flush, submit, type Submission } from './net/queue'
import { bestScores, soundSetting } from './storage'
import { el } from './ui/dom'
import { groupsScreen } from './ui/groups'
import { homeScreen } from './ui/home'
import { leaderboardScreen } from './ui/leaderboard'
import { nicknameScreen } from './ui/nickname'
import { playScreen } from './ui/play'
import { resultsScreen } from './ui/results'
import { settingsScreen } from './ui/settings'

registerSW({ immediate: true })

/** Where the app is when no Game is running. */
type View = 'home' | 'nickname' | 'leaderboard' | 'settings' | 'groups'

const tone = new TonePlayer()
let clefMode: ClefMode = 'BOTH'
let soundOn = soundSetting.isOn()
let localBest = bestScores.all()
let player: PlayerInfo | null = null
let view: View = 'home'
let submission: Promise<Submission> | null = null

/** The higher of this device's Best score and the Player's Best score on the server. */
function best(): Record<ClefMode, number> {
  return Object.fromEntries(CLEF_MODES.map((m) => [m, Math.max(localBest[m], player?.best[m] ?? 0)])) as Record<
    ClefMode,
    number
  >
}

const game = new Game({
  onAnswer(prompt, correct) {
    if (soundOn) tone.play(prompt)
    if (!correct) navigator.vibrate?.(60)
  },
  onFinished(result) {
    const newBest = result.score > best()[result.clefMode]
    if (result.score > localBest[result.clefMode]) {
      bestScores.save(result.clefMode, result.score)
      localBest = bestScores.all()
    }
    if (newBest && soundOn) tone.playFanfare()
    const clientId = enqueue(result)
    submission = player ? submit(clientId) : null
    void submission?.then(refreshPlayer)
    return newBest
  },
})

function start(): void {
  tone.unlock()
  game.start(clefMode)
}

const app = document.querySelector<HTMLDivElement>('#app')!
document.body.append(el('div', 'rotate-overlay', el('div', 'rotate-icon', '📱'), el('p', '', t.rotate)))

function show(next: View): void {
  view = next
  renderView()
}

function setPlayer(p: PlayerInfo | null): void {
  player = p
  if (p) void flush().then(refreshPlayer)
}

async function refreshPlayer(): Promise<void> {
  try {
    player = await api.myPlayer()
    if (game.current.kind === 'home' && view === 'home') renderView()
  } catch {
    // Offline: keep what we have.
  }
}

function renderView(): void {
  const home = () => show('home')
  switch (view) {
    case 'home':
      app.replaceChildren(
        homeScreen({
          clefMode,
          best: best(),
          soundOn,
          nickname: player?.nickname ?? null,
          onClefMode(mode) {
            clefMode = mode
            renderView()
          },
          onSoundOn(on) {
            soundOn = on
            soundSetting.set(on)
          },
          onStart: start,
          onLeaderboard: () => show('leaderboard'),
          onPlayer: () => show(player ? 'settings' : 'nickname'),
        }),
      )
      break
    case 'nickname':
      app.replaceChildren(
        nicknameScreen((p) => {
          setPlayer(p)
          show('home')
        }, home),
      )
      break
    case 'leaderboard':
      app.replaceChildren(leaderboardScreen(clefMode, home))
      break
    case 'settings':
      if (!player) return show('nickname')
      app.replaceChildren(
        settingsScreen({
          player,
          onPlayerChanged(p) {
            const previousId = player?.id
            setPlayer(p)
            if (p === null) {
              alert(t.deleted)
              show('home')
            } else if (p.id !== previousId) {
              // A transfer code brought in another Player.
              show('home')
            }
          },
          onGroups: () => show('groups'),
          onBack: home,
        }),
      )
      break
    case 'groups':
      app.replaceChildren(groupsScreen(() => show('settings')))
      break
  }
}

let shown: Screen['kind'] | null = null
let play: ReturnType<typeof playScreen> | null = null
let results: ReturnType<typeof resultsScreen> | null = null

game.subscribe((screen) => {
  const isNew = screen.kind !== shown && !(screen.kind === 'playing' && shown === 'countdown')
  shown = screen.kind
  switch (screen.kind) {
    case 'home':
      play = results = null
      view = 'home'
      renderView()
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
        submission,
        onPlayAgain: start,
        onHome: () => game.goHome(),
      })
      app.replaceChildren(results.root)
      break
  }
  void updateWakeLock(screen.kind === 'countdown' || screen.kind === 'playing')
})

// First launch: find out who this device plays as; offer a nickname when there is none yet.
void (async () => {
  try {
    setPlayer(await api.myPlayer())
    if (!player && game.current.kind === 'home' && view === 'home') show('nickname')
    else if (game.current.kind === 'home' && view === 'home') renderView()
  } catch {
    // Offline: play now, compete later.
  }
})()

window.addEventListener('online', () => {
  if (player) void flush().then(refreshPlayer)
  else void api.myPlayer().then(setPlayer, () => {})
  if (game.current.kind === 'home' && view === 'home') renderView()
})
window.addEventListener('offline', () => {
  if (game.current.kind === 'home' && view === 'home') renderView()
})

// Keyboard: C–H answer, Space/Enter starts or plays again, Esc goes home.
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
  const screen = game.current
  const key = e.key.toUpperCase()
  if (screen.kind === 'playing' && (NOTE_NAMES as readonly string[]).includes(key)) {
    game.answer(key as NoteName)
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (screen.kind === 'home' && view === 'home') start()
    else if (screen.kind === 'results' && results?.unlocked()) start()
    else return
  } else if (e.key === 'Escape') {
    if (screen.kind !== 'home') game.goHome()
    else if (view !== 'home') show('home')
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
