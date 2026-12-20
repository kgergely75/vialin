import { createClient } from '@supabase/supabase-js'
import type { ClefMode } from '../model/notation'

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY)

/** A refusal from the server (e.g. `nickname_taken`), or `network` when it could not be reached. */
export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

export interface PlayerInfo {
  id: string
  nickname: string
  best: Record<ClefMode, number>
}

export interface BoardRow {
  place: number
  nickname: string
  score: number
  me: boolean
}

export interface Board {
  rows: BoardRow[]
  me: BoardRow | null
  players: number
}

export type Period = 'week' | 'all'

export interface GroupInfo {
  id: string
  name: string
  joinCode: string
  isOwner: boolean
  members: number
}

export interface Member {
  playerId: string
  nickname: string
  isOwner: boolean
  me: boolean
}

/** The caller's weekly Place in a Clef mode before and after a Game. */
export interface PlaceChange {
  before: number | null
  after: number | null
}

let session: Promise<void> | null = null

/** Every device plays under an anonymous login, created on first use and kept by the browser. */
function ensureSession(): Promise<void> {
  session ??= (async () => {
    const { data } = await supabase.auth.getSession()
    if (data.session) return
    const { error } = await supabase.auth.signInAnonymously()
    if (error) throw new ApiError(error.status ? 'auth_failed' : 'network')
  })().catch((e) => {
    session = null
    throw e instanceof ApiError ? e : new ApiError('network')
  })
  return session
}

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!navigator.onLine) throw new ApiError('network')
  await ensureSession()
  const { data, error } = await supabase.rpc(fn, args)
  if (error) {
    // Our functions refuse with short snake_case codes; anything else is a transport problem.
    throw new ApiError(/^[a-z_]+$/.test(error.message) ? error.message : 'network')
  }
  return data as T
}

export const api = {
  myPlayer: () => call<PlayerInfo | null>('my_player'),
  setNickname: (nickname: string) => call<PlayerInfo>('set_nickname', { p_nickname: nickname }),
  newTransferCode: () => call<string>('new_transfer_code'),
  useTransferCode: (code: string) => call<PlayerInfo>('use_transfer_code', { p_code: code }),
  deleteMyPlayer: () => call<void>('delete_my_player'),

  submitGame: (g: {
    clientId: string
    clefMode: ClefMode
    score: number
    correct: number
    answered: number
    averageMs: number | null
    fastestMs: number | null
    playedAt: string
  }) =>
    call<PlaceChange>('submit_game', {
      p_client_id: g.clientId,
      p_clef_mode: g.clefMode,
      p_score: g.score,
      p_correct: g.correct,
      p_answered: g.answered,
      p_average_ms: g.averageMs,
      p_fastest_ms: g.fastestMs,
      p_played_at: g.playedAt,
    }),

  leaderboard: (mode: ClefMode, period: Period, group: string | null) =>
    call<Board>('leaderboard', { p_mode: mode, p_period: period, p_group: group }),

  myGroups: () => call<GroupInfo[]>('my_groups'),
  createGroup: (name: string) => call<GroupInfo>('create_group', { p_name: name }),
  joinGroup: (code: string) => call<GroupInfo>('join_group', { p_code: code }),
  leaveGroup: (group: string) => call<void>('leave_group', { p_group: group }),
  groupMembers: (group: string) => call<Member[]>('group_member_list', { p_group: group }),
  renameGroup: (group: string, name: string) => call<void>('rename_group', { p_group: group, p_name: name }),
  newJoinCode: (group: string) => call<string>('new_join_code', { p_group: group }),
  removeMember: (group: string, player: string) => call<void>('remove_member', { p_group: group, p_player: player }),
  deleteGroup: (group: string) => call<void>('delete_group', { p_group: group }),
}
