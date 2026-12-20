import type { GameResult } from '../game/game'
import { api, ApiError, type PlaceChange } from './api'

const KEY = 'vialin.pendingGames'

/** A finished Game waiting to be sent; it keeps its id so a retry is never stored twice. */
interface PendingGame {
  clientId: string
  result: GameResult
  playedAt: string
}

/** What became of a Game sent to the server. */
export type Submission = { kind: 'placed'; place: PlaceChange } | { kind: 'offline' } | { kind: 'rejected' }

function load(): PendingGame[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as PendingGame[]
  } catch {
    return []
  }
}

function store(games: PendingGame[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(games))
  } catch {
    // Without storage, an unsent Game is lost when the page closes; nothing else to do.
  }
}

export function enqueue(result: GameResult): string {
  const clientId = crypto.randomUUID()
  store([...load(), { clientId, result, playedAt: new Date().toISOString() }])
  return clientId
}

async function send(game: PendingGame): Promise<Submission> {
  const r = game.result
  try {
    const place = await api.submitGame({
      clientId: game.clientId,
      clefMode: r.clefMode,
      score: r.score,
      correct: r.correct,
      answered: r.answered,
      averageMs: r.averageResponseMillis === null ? null : Math.round(r.averageResponseMillis),
      fastestMs: r.fastestResponseMillis === null ? null : Math.round(r.fastestResponseMillis),
      playedAt: game.playedAt,
    })
    return { kind: 'placed', place }
  } catch (e) {
    const code = e instanceof ApiError ? e.code : 'network'
    // Without a Player yet, or without a connection, keep the Game for later.
    if (code === 'network' || code === 'no_player' || code === 'auth_failed' || code === 'rate_limited') {
      return { kind: 'offline' }
    }
    return { kind: 'rejected' }
  }
}

let flushing: Promise<Map<string, Submission>> | null = null

/** Sends queued Games in order, stopping at the first one that can't be sent yet. */
export function flush(): Promise<Map<string, Submission>> {
  flushing ??= (async () => {
    const outcomes = new Map<string, Submission>()
    for (const game of load()) {
      const outcome = await send(game)
      outcomes.set(game.clientId, outcome)
      if (outcome.kind === 'offline') break
      store(load().filter((g) => g.clientId !== game.clientId))
    }
    return outcomes
  })().finally(() => (flushing = null))
  return flushing
}

/** Sends everything queued and reports what happened to one particular Game. */
export async function submit(clientId: string): Promise<Submission> {
  let outcome = (await flush()).get(clientId)
  // A flush already running when this Game was queued may have missed it.
  if (!outcome && load().some((g) => g.clientId === clientId)) outcome = (await flush()).get(clientId)
  return outcome ?? { kind: 'offline' }
}

export function pendingCount(): number {
  return load().length
}
